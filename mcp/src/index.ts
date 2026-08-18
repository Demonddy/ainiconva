import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { sessionToContextPrompt, type SessionFile, type SessionMessage } from "../../src/lib/format.ts";

const token = process.env.AINICONVA_TOKEN ?? "";
const apiUrl = process.env.AINICONVA_URL ?? "";

if (!token || !apiUrl) {
  console.error("Set AINICONVA_TOKEN and AINICONVA_URL");
  process.exit(1);
}

const messageSchema = z.object({
  role: z.enum(["system", "user", "assistant"]),
  content: z.string().min(1).max(100_000),
  model: z.string().max(80).optional(),
});

type ListedSession = {
  id: string;
  title: string;
  source_model?: string | null;
  source_platform?: string | null;
  updated_at?: string | null;
};

type PulledSession = {
  id: string;
  title: string;
  source?: { platform?: string | null; model?: string | null };
  messages: Array<{
    role: string;
    content: string;
    model?: string | null;
    created_at?: string;
  }>;
};

async function callApi(action: string, body: Record<string, unknown> = {}) {
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ action, ...body }),
  });
  const json = (await response.json()) as unknown;
  if (!response.ok) {
    const rec = json && typeof json === "object" ? (json as { error?: string }) : {};
    throw new Error(rec.error || `HTTP ${response.status}`);
  }
  return json;
}

function textResult(data: unknown) {
  return {
    content: [{ type: "text" as const, text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }],
  };
}

function asSessionFile(pulled: PulledSession): SessionFile & { id: string } {
  const messages: SessionMessage[] = pulled.messages
    .filter((m) => m.role === "user" || m.role === "assistant" || m.role === "system")
    .map((m) => ({
      role: m.role as SessionMessage["role"],
      content: m.content,
      ...(m.model ? { model: m.model } : {}),
      ...(m.created_at ? { created_at: m.created_at } : {}),
    }));
  return {
    format: "ainiconva/v1",
    id: pulled.id,
    title: pulled.title,
    source: {
      platform: pulled.source?.platform ?? "ainiconva",
      model: pulled.source?.model ?? undefined,
    },
    messages,
  };
}

async function resolveSession(id?: string, query?: string): Promise<PulledSession> {
  if (id) {
    return (await callApi("pull_session", { id })) as PulledSession;
  }
  if (!query?.trim()) {
    throw new Error("Provide id or query so I can pull a cloud session into this chat");
  }
  const search = (await callApi("search_sessions", { query: query.trim() })) as {
    sessions?: ListedSession[];
    matched_ids?: string[];
  };
  const listed = (await callApi("list_sessions")) as { sessions?: ListedSession[] };
  const needle = query.trim().toLowerCase();
  const fromList = (listed.sessions ?? []).find((s) => s.title.toLowerCase().includes(needle));
  const fromSearch = search.sessions?.[0];
  const chosenId = fromList?.id ?? fromSearch?.id ?? search.matched_ids?.[0];
  if (!chosenId) throw new Error(`No Ainiconva session matched “${query}”`);
  return (await callApi("pull_session", { id: chosenId })) as PulledSession;
}

const server = new McpServer({
  name: "ainiconva",
  version: "0.2.0",
});

server.registerTool(
  "list_sessions",
  {
    description:
      "List Ainiconva cloud conversation sessions. After the user picks one, call add_to_context so this chat can continue that session.",
  },
  async () => textResult(await callApi("list_sessions")),
);

server.registerTool(
  "add_to_context",
  {
    description:
      "Pull a session from the user's Ainiconva cloud and add it to THIS client chat as prior context. Use when the user says upload/pull/load/continue a saved session. Then continue from the last message; do not start a new thread.",
    inputSchema: {
      id: z.string().uuid().optional().describe("Session UUID from list_sessions"),
      query: z.string().min(2).max(120).optional().describe("Title or search text if id is unknown"),
    },
  },
  async ({ id, query }) => {
    const pulled = await resolveSession(id, query);
    const file = asSessionFile(pulled);
    if (!file.messages.length) throw new Error("That session has no messages yet");
    return textResult(sessionToContextPrompt(file));
  },
);

server.registerTool(
  "get_session",
  {
    description: "Fetch a full Ainiconva session as structured JSON (user prompts + AI replies)",
    inputSchema: { id: z.string().uuid() },
  },
  async ({ id }) => textResult(await callApi("get_session", { id })),
);

server.registerTool(
  "pull_session",
  {
    description:
      "Pull a saved conversation from Ainiconva cloud. Prefer add_to_context when the user wants it loaded into the current chat.",
    inputSchema: { id: z.string().uuid() },
  },
  async ({ id }) => {
    const pulled = (await callApi("pull_session", { id })) as PulledSession;
    return textResult({
      ...pulled,
      context: sessionToContextPrompt(asSessionFile(pulled)),
    });
  },
);

server.registerTool(
  "push_session",
  {
    description: "Save or update the current conversation into Ainiconva cloud",
    inputSchema: {
      title: z.string().min(1).max(200),
      messages: z.array(messageSchema).min(1).max(1000),
      id: z.string().uuid().optional(),
      source_platform: z.string().max(40).optional(),
      source_model: z.string().max(80).optional(),
    },
  },
  async (input) => textResult(await callApi("push_session", input)),
);

server.registerTool(
  "search_sessions",
  {
    description: "Search saved Ainiconva sessions by title or message content",
    inputSchema: { query: z.string().min(2).max(120) },
  },
  async ({ query }) => textResult(await callApi("search_sessions", { query })),
);

server.registerTool(
  "merge_sessions",
  {
    description: "Merge two sessions into a new cloud session",
    inputSchema: {
      source_id: z.string().uuid(),
      target_id: z.string().uuid(),
      title: z.string().min(1).max(200).optional(),
    },
  },
  async (input) => textResult(await callApi("merge_sessions", input)),
);

server.registerTool(
  "keep_session",
  {
    description: "Star/keep a session so it stays easy to find",
    inputSchema: {
      id: z.string().uuid(),
      keep: z.boolean().optional(),
    },
  },
  async ({ id, keep }) => textResult(await callApi("keep_session", { id, keep: keep ?? true })),
);

server.registerPrompt(
  "continue_session",
  {
    title: "Continue Ainiconva session",
    description: "Pull a cloud session and continue it in this client chat",
    argsSchema: {
      id: z.string().optional(),
      query: z.string().optional(),
    },
  },
  async ({ id, query }) => {
    const pulled = await resolveSession(id || undefined, query || undefined);
    return {
      messages: [
        {
          role: "user" as const,
          content: {
            type: "text" as const,
            text: sessionToContextPrompt(asSessionFile(pulled)),
          },
        },
      ],
    };
  },
);

server.registerResource(
  "session",
  new ResourceTemplate("ainiconva://session/{id}", {
    list: async () => {
      const listed = (await callApi("list_sessions")) as { sessions?: ListedSession[] };
      return {
        resources: (listed.sessions ?? []).map((s) => ({
          uri: `ainiconva://session/${s.id}`,
          name: s.title,
          mimeType: "text/plain",
          description: "Ainiconva conversation to add as client-chat context",
        })),
      };
    },
  }),
  {
    title: "Ainiconva session",
    description: "A saved conversation from Ainiconva cloud, formatted to continue in this chat",
  },
  async (uri, variables) => {
    const id = String(variables.id);
    const pulled = (await callApi("pull_session", { id })) as PulledSession;
    return {
      contents: [
        {
          uri: uri.href,
          mimeType: "text/plain",
          text: sessionToContextPrompt(asSessionFile(pulled)),
        },
      ],
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);

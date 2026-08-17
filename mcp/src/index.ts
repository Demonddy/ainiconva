import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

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
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

const server = new McpServer({
  name: "ainiconva",
  version: "0.1.0",
});

server.registerTool(
  "list_sessions",
  { description: "List Ainiconva cloud conversation sessions" },
  async () => textResult(await callApi("list_sessions")),
);

server.registerTool(
  "get_session",
  {
    description: "Pull a full session, including user prompts and AI replies, for context",
    inputSchema: { id: z.string().uuid() },
  },
  async ({ id }) => textResult(await callApi("get_session", { id })),
);

server.registerTool(
  "pull_session",
  {
    description: "Same as get_session: retrieve a saved conversation so any model can continue it",
    inputSchema: { id: z.string().uuid() },
  },
  async ({ id }) => textResult(await callApi("pull_session", { id })),
);

server.registerTool(
  "push_session",
  {
    description: "Save or update a conversation session in Ainiconva cloud",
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
    description: "Search saved sessions by title or message content",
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

const transport = new StdioServerTransport();
await server.connect(transport);

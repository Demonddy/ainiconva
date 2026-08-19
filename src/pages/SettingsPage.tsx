import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { createAccessToken, listAccessTokens, revokeAccessToken } from "../lib/sessions";
import type { AccessTokenRow } from "../lib/database.types";
import { publicEnv } from "../lib/runtimeEnv";

export function SettingsPage() {
  const [tokens, setTokens] = useState<AccessTokenRow[]>([]);
  const [name, setName] = useState("Cursor");
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mcpUrl = publicEnv().VITE_MCP_API_URL;

  async function refresh() {
    setTokens(await listAccessTokens());
  }

  useEffect(() => {
    refresh().catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load tokens"));
  }, []);

  const snippet = useMemo(() => {
    const token = freshToken ?? "ain_live_YOUR_TOKEN";
    return JSON.stringify(
      {
        mcpServers: {
          ainiconva: {
            command: "npx",
            args: ["tsx", "./mcp/src/index.ts"],
            env: {
              AINICONVA_TOKEN: token,
              AINICONVA_URL: mcpUrl,
            },
          },
        },
      },
      null,
      2,
    );
  }, [freshToken, mcpUrl]);

  return (
    <div className="space-y-3 pb-2 sm:space-y-4">
      <section className="glass rounded-3xl p-4 sm:p-5">
        <h1 className="text-xl font-semibold">Connect any AI model</h1>
        <p className="mt-2 text-sm text-white/70">
          Create a personal access token, then add Ainiconva as an MCP server in Cursor or Claude.
          In the client chat, ask: “Pull my Ainiconva session and add it to this conversation as context.”
        </p>
        <p className="mt-3 text-sm text-white/55">
          Display name and preferred client live in <Link className="underline decoration-white/30 underline-offset-2 hover:text-white" to="/profile">Profile</Link>.
        </p>
      </section>

      <section className="glass rounded-3xl p-4 sm:p-5">
        <h2 className="mb-3 font-medium">Pull a session into a client AI</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-white/70">
          <li>
            Connect MCP below, then in Cursor or Claude say: “List my Ainiconva sessions and add [title]
            to this chat as context.”
          </li>
          <li>
            Or in the library, tap <strong>Add to AI context</strong> and paste the block into any model.
          </li>
          <li>The model should treat that transcript as prior history and continue from the last message.</li>
        </ol>
      </section>

      <section className="glass rounded-3xl p-4 sm:p-5">
        <h2 className="mb-3 font-medium">Access tokens</h2>
        <form
          className="mb-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={async (event) => {
            event.preventDefault();
            setError(null);
            try {
              const created = await createAccessToken(name.trim() || "MCP");
              setFreshToken(created.token);
              await refresh();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Could not create token");
            }
          }}
        >
          <input
            className="flex-1 rounded-2xl border border-white/20 bg-white/10 px-3 py-3 outline-none"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Token name"
          />
          <button className="glass-strong rounded-full px-4 py-3 text-sm" type="submit">
            Create token
          </button>
        </form>
        {freshToken ? (
          <p className="mb-4 break-all rounded-2xl bg-emerald-400/10 p-3 text-sm">
            Copy this token now. It will not be shown again.
            <br />
            <code>{freshToken}</code>
          </p>
        ) : null}
        <ul className="space-y-2 text-sm">
          {tokens.map((token) => (
            <li key={token.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white/8 px-3 py-2">
              <span>
                {token.name} · {token.token_prefix}…{" "}
                {token.revoked_at ? <span className="text-white/45">revoked</span> : null}
              </span>
              {!token.revoked_at ? (
                <button
                  className="text-rose-100"
                  type="button"
                  onClick={async () => {
                    await revokeAccessToken(token.id);
                    await refresh();
                  }}
                >
                  Revoke
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="glass rounded-3xl p-4 sm:p-5">
        <h2 className="mb-3 font-medium">Cursor MCP snippet</h2>
        <p className="mb-3 text-sm text-white/65">
          From the Ainiconva repo root, paste this into Cursor MCP settings. Point{" "}
          <code>args</code> at this repository&apos;s <code>mcp/src/index.ts</code>.
        </p>
        <pre className="overflow-auto rounded-2xl bg-black/25 p-4 text-xs">{snippet}</pre>
        <button
          className="glass mt-3 rounded-full px-4 py-2 text-sm"
          type="button"
          onClick={() => void navigator.clipboard.writeText(snippet)}
        >
          Copy snippet
        </button>
      </section>
      {error ? <p className="text-sm text-rose-200">{error}</p> : null}
    </div>
  );
}

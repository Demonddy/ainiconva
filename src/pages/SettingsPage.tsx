import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import { createAccessToken, listAccessTokens, revokeAccessToken } from "../lib/sessions";
import type { AccessTokenRow } from "../lib/database.types";
import { publicEnv } from "../lib/runtimeEnv";

export function SettingsPage() {
  const { t } = useTranslation();
  const [tokens, setTokens] = useState<AccessTokenRow[]>([]);
  const [name, setName] = useState("Cursor");
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mcpUrl = publicEnv().VITE_MCP_API_URL;

  async function refresh() {
    setTokens(await listAccessTokens());
  }

  useEffect(() => {
    refresh().catch((err: unknown) => setError(err instanceof Error ? err.message : t("errors.couldNotLoadTokens")));
  }, [t]);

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
        <h1 className="text-xl font-semibold">{t("settings.title")}</h1>
        <p className="mt-2 text-sm text-white/70">{t("settings.intro")}</p>
        <p className="mt-3 text-sm text-white/55">
          <Trans
            i18nKey="settings.profileHint"
            components={{
              profile: (
                <Link className="underline decoration-white/30 underline-offset-2 hover:text-white" to="/profile" />
              ),
            }}
          />
        </p>
      </section>

      <section className="glass rounded-3xl p-4 sm:p-5">
        <h2 className="mb-3 font-medium">{t("settings.pullTitle")}</h2>
        <ol className="list-decimal space-y-2 ps-5 text-sm text-white/70">
          <li>{t("settings.step1")}</li>
          <li>
            <Trans i18nKey="settings.step2" components={{ strong: <strong /> }} />
          </li>
          <li>{t("settings.step3")}</li>
        </ol>
      </section>

      <section className="glass rounded-3xl p-4 sm:p-5">
        <h2 className="mb-3 font-medium">{t("settings.tokensTitle")}</h2>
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
              setError(err instanceof Error ? err.message : t("errors.couldNotCreateToken"));
            }
          }}
        >
          <input
            className="flex-1 rounded-2xl border border-white/20 bg-white/10 px-3 py-3 outline-none"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("settings.tokenName")}
          />
          <button className="glass-strong rounded-full px-4 py-3 text-sm" type="submit">
            {t("settings.createToken")}
          </button>
        </form>
        {freshToken ? (
          <p className="mb-4 break-all rounded-2xl bg-emerald-400/10 p-3 text-sm">
            {t("settings.copyToken")}
            <br />
            <code>{freshToken}</code>
          </p>
        ) : null}
        <ul className="space-y-2 text-sm">
          {tokens.map((token) => (
            <li key={token.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white/8 px-3 py-2">
              <span>
                {token.name} · {token.token_prefix}…{" "}
                {token.revoked_at ? <span className="text-white/45">{t("settings.revoked")}</span> : null}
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
                  {t("settings.revoke")}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="glass rounded-3xl p-4 sm:p-5">
        <h2 className="mb-3 font-medium">{t("settings.snippetTitle")}</h2>
        <p className="mb-3 text-sm text-white/65">{t("settings.snippetHint")}</p>
        <pre className="overflow-auto rounded-2xl bg-black/25 p-4 text-xs">{snippet}</pre>
        <button
          className="glass mt-3 rounded-full px-4 py-2 text-sm"
          type="button"
          onClick={() => void navigator.clipboard.writeText(snippet)}
        >
          {t("settings.copySnippet")}
        </button>
      </section>
      {error ? <p className="text-sm text-rose-200">{error}</p> : null}
    </div>
  );
}

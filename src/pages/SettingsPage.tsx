import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import { createAccessToken, listAccessTokens, revokeAccessToken } from "../lib/sessions";
import type { AccessTokenRow } from "../lib/database.types";
import {
  appOrigin,
  buildMcpClientConfigs,
  mcpRemoteUrl,
  snippetForClient,
  type McpClientId,
  type McpConnectMode,
} from "../lib/mcpRemote";

export function SettingsPage() {
  const { t } = useTranslation();
  const [tokens, setTokens] = useState<AccessTokenRow[]>([]);
  const [name, setName] = useState("CI");
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedClient, setSelectedClient] = useState<McpClientId>("cursor");
  const [mode, setMode] = useState<McpConnectMode>("remote");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const remoteUrl = mcpRemoteUrl();
  const origin = appOrigin();
  const clients = useMemo(() => buildMcpClientConfigs(remoteUrl, origin), [remoteUrl, origin]);
  const activeClient = clients.find((c) => c.id === selectedClient) ?? clients[0];
  const activeSnippet = snippetForClient(activeClient, mode);

  async function refresh() {
    setTokens(await listAccessTokens());
  }

  useEffect(() => {
    refresh().catch((err: unknown) => setError(err instanceof Error ? err.message : t("errors.couldNotLoadTokens")));
  }, [t]);

  return (
    <div className="space-y-3 pb-2 sm:space-y-4">
      <section className="glass rounded-3xl p-4 sm:p-5">
        <h1 className="text-xl font-semibold">{t("settings.title")}</h1>
        <p className="mt-2 text-sm text-white/70">{t("settings.introRemote")}</p>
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
        <div className="mb-4 flex flex-wrap gap-2">
          <button
            type="button"
            className={`rounded-full px-3 py-1.5 text-sm ${mode === "remote" ? "bg-white/20" : "bg-white/8 text-white/70"}`}
            onClick={() => setMode("remote")}
          >
            {t("settings.modeRemote")}
          </button>
          <button
            type="button"
            className={`rounded-full px-3 py-1.5 text-sm ${mode === "npm" ? "bg-white/20" : "bg-white/8 text-white/70"}`}
            onClick={() => setMode("npm")}
          >
            {t("settings.modeNpm")}
          </button>
        </div>

        <h2 className="mb-2 font-medium">
          {mode === "remote" ? t("settings.remoteTitle") : t("settings.npmTitle")}
        </h2>
        <p className="mb-4 text-sm text-white/65">
          {mode === "remote" ? t("settings.remoteHint") : t("settings.npmHint", { origin })}
        </p>

        {mode === "remote" ? (
          <p className="mb-4 break-all rounded-2xl bg-white/8 px-3 py-2 font-mono text-xs text-emerald-100/90">
            {remoteUrl}
          </p>
        ) : (
          <p className="mb-4 rounded-2xl bg-white/8 px-3 py-2 font-mono text-xs text-white/80">
            {t("settings.npmLoginCmd", { origin })}
          </p>
        )}

        <div className="mb-4 flex flex-wrap gap-2">
          {clients.map((client) => (
            <button
              key={client.id}
              type="button"
              className={`rounded-full px-3 py-1.5 text-sm ${
                selectedClient === client.id ? "bg-white/20" : "bg-white/8 text-white/70"
              }`}
              onClick={() => setSelectedClient(client.id)}
            >
              {client.name}
            </button>
          ))}
        </div>

        <p className="mb-2 text-xs text-white/50">
          {t("settings.configPath")}: <span className="text-white/70">{activeClient.configPath}</span>
        </p>
        {activeClient.note ? <p className="mb-3 text-sm text-white/60">{activeClient.note}</p> : null}
        {activeClient.cliCommand && mode === "remote" ? (
          <p className="mb-3 break-all rounded-2xl bg-black/20 px-3 py-2 font-mono text-xs text-white/75">
            {activeClient.cliCommand}
          </p>
        ) : null}

        <pre className="overflow-auto rounded-2xl bg-black/25 p-4 text-xs">{activeSnippet}</pre>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            className="glass rounded-full px-4 py-2 text-sm"
            type="button"
            onClick={() => void navigator.clipboard.writeText(activeSnippet)}
          >
            {t("settings.copySnippet")}
          </button>
          {mode === "remote" ? (
            <>
              <button
                className="glass rounded-full px-4 py-2 text-sm"
                type="button"
                onClick={() => void navigator.clipboard.writeText(remoteUrl)}
              >
                {t("settings.copyUrl")}
              </button>
              {activeClient.replitInstallUrl ? (
                <a
                  className="glass rounded-full px-4 py-2 text-sm"
                  href={activeClient.replitInstallUrl}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {t("settings.openReplit")}
                </a>
              ) : null}
            </>
          ) : null}
        </div>
      </section>

      <section className="glass rounded-3xl p-4 sm:p-5">
        <h2 className="mb-3 font-medium">{t("settings.pullTitle")}</h2>
        <ol className="list-decimal space-y-2 ps-5 text-sm text-white/70">
          <li>{mode === "remote" ? t("settings.remoteStep1") : t("settings.npmStep1")}</li>
          <li>{mode === "remote" ? t("settings.remoteStep2") : t("settings.npmStep2")}</li>
          <li>
            <Trans i18nKey="settings.step2" components={{ strong: <strong /> }} />
          </li>
        </ol>
      </section>

      <section className="glass rounded-3xl p-4 sm:p-5">
        <button
          className="flex w-full items-center justify-between text-left font-medium"
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
        >
          {t("settings.advancedTitle")}
          <span className="text-sm text-white/50">{showAdvanced ? "−" : "+"}</span>
        </button>
        {showAdvanced ? (
          <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
            <p className="text-sm text-white/60">{t("settings.advancedHint")}</p>
            <form
              className="flex flex-col gap-2 sm:flex-row"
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
              <p className="break-all rounded-2xl bg-emerald-400/10 p-3 text-sm">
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
          </div>
        ) : null}
      </section>

      {error ? <p className="text-sm text-rose-200">{error}</p> : null}
    </div>
  );
}

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Download } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";
import { usePwaInstall } from "../hooks/usePwaInstall";
import { createAccessToken, listAccessTokens, revokeAccessToken } from "../lib/sessions";
import type { AccessTokenRow } from "../lib/database.types";
import {
  appOrigin,
  buildMcpClientConfigs,
  mcpRemoteUrl,
  stdioClientSnippet,
  type McpClientId,
} from "../lib/mcpRemote";
import { registerMcpOAuthClient } from "../lib/mcpOAuthClient";

export function SettingsPage() {
  const { t } = useTranslation();
  const pwa = usePwaInstall();
  const [tokens, setTokens] = useState<AccessTokenRow[]>([]);
  const [name, setName] = useState("CI");
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedClient, setSelectedClient] = useState<McpClientId>("cursor");
  const [showStdio, setShowStdio] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [oauthClientId, setOauthClientId] = useState("");
  const [oauthClientSecret, setOauthClientSecret] = useState("");
  const [oauthBusy, setOauthBusy] = useState(false);

  const remoteUrl = mcpRemoteUrl();
  const origin = appOrigin();
  const oauthCreds = useMemo(
    () => ({ clientId: oauthClientId, clientSecret: oauthClientSecret }),
    [oauthClientId, oauthClientSecret],
  );
  const clients = useMemo(
    () => buildMcpClientConfigs(remoteUrl, origin, oauthCreds),
    [remoteUrl, origin, oauthCreds],
  );
  const activeClient = clients.find((c) => c.id === selectedClient) ?? clients[0];
  const stdio = useMemo(() => stdioClientSnippet(origin, remoteUrl, oauthCreds), [origin, remoteUrl, oauthCreds]);

  async function generateOAuthClient() {
    setOauthBusy(true);
    setError(null);
    try {
      const created = await registerMcpOAuthClient(origin);
      setOauthClientId(created.clientId);
      setOauthClientSecret(created.clientSecret);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("settings.oauthGenerateFailed"));
    } finally {
      setOauthBusy(false);
    }
  }

  async function refresh() {
    setTokens(await listAccessTokens());
  }

  useEffect(() => {
    refresh().catch((err: unknown) => setError(err instanceof Error ? err.message : t("errors.couldNotLoadTokens")));
  }, [t]);

  async function copy(text: string, label: string) {
    await navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <div className="space-y-3 pb-2 sm:space-y-4">
      <section className="glass rounded-3xl p-4 sm:p-5">
        <h1 className="text-xl font-semibold">{t("settings.title")}</h1>
        <p className="mt-2 text-sm text-white/70">{t("settings.fastIntro")}</p>
      </section>

      {pwa.standalone ? null : (
        <section className="glass rounded-3xl p-4 sm:p-5">
          <h2 className="text-lg font-medium">{t("install.settingsTitle")}</h2>
          <p className="mt-2 text-sm text-white/70">{t("install.settingsBody")}</p>
          <p className="mt-2 text-xs leading-relaxed text-white/50">{t(`install.how.${pwa.platform}`)}</p>
          {pwa.canNativeInstall ? (
            <button
              className="glass-strong mt-4 inline-flex items-center rounded-full px-4 py-2.5 text-sm font-medium"
              type="button"
              onClick={() => void pwa.install()}
            >
              <Download className="me-1.5 h-3.5 w-3.5" />
              {t("install.cta")}
            </button>
          ) : null}
        </section>
      )}

      <section className="glass rounded-3xl border border-emerald-400/25 p-4 sm:p-5">
        <h2 className="text-lg font-medium text-emerald-100">{t("settings.fastTitle")}</h2>
        <ol className="mt-3 list-decimal space-y-2 ps-5 text-sm text-white/75">
          <li>{t("settings.fastStep1")}</li>
          <li>{t("settings.fastStep2")}</li>
          <li>{t("settings.fastStep3")}</li>
        </ol>
        <p className="mt-4 break-all rounded-2xl bg-black/30 px-3 py-2.5 font-mono text-sm text-emerald-100">
          {remoteUrl}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            className="glass-strong rounded-full px-4 py-2.5 text-sm font-medium"
            type="button"
            onClick={() => void copy(remoteUrl, "url")}
          >
            {copied === "url" ? t("settings.copied") : t("settings.copyUrl")}
          </button>
          <button
            className="glass rounded-full px-4 py-2.5 text-sm"
            type="button"
            onClick={() => void copy(activeClient.snippet, "snippet")}
          >
            {copied === "snippet" ? t("settings.copied") : t("settings.copySnippet")}
          </button>
        </div>
      </section>

      <section className="glass rounded-3xl p-4 sm:p-5">
        <h2 className="text-lg font-medium">{t("settings.oauthTitle")}</h2>
        <p className="mt-2 text-sm text-white/70">{t("settings.oauthHint")}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            {t("settings.oauthClientId")}
            <span className="mt-1 flex gap-2">
              <input
                className="min-w-0 flex-1 rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 font-mono text-xs outline-none"
                autoComplete="off"
                spellCheck={false}
                value={oauthClientId}
                onChange={(e) => setOauthClientId(e.target.value)}
                placeholder={t("settings.oauthClientIdPlaceholder")}
              />
              <button
                className="glass shrink-0 rounded-full px-3 py-2 text-sm disabled:opacity-40"
                type="button"
                disabled={!oauthClientId.trim()}
                onClick={() => void copy(oauthClientId.trim(), "oauth-id")}
              >
                {copied === "oauth-id" ? t("settings.copied") : t("settings.copy")}
              </button>
            </span>
          </label>
          <label className="block text-sm">
            {t("settings.oauthClientSecret")}
            <span className="mt-1 flex gap-2">
              <input
                className="min-w-0 flex-1 select-all rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 font-mono text-xs outline-none"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={oauthClientSecret}
                onChange={(e) => setOauthClientSecret(e.target.value)}
                placeholder={t("settings.oauthClientSecretPlaceholder")}
              />
              <button
                className="glass shrink-0 rounded-full px-3 py-2 text-sm disabled:opacity-40"
                type="button"
                disabled={!oauthClientSecret.trim()}
                onClick={() => void copy(oauthClientSecret.trim(), "oauth-secret")}
              >
                {copied === "oauth-secret" ? t("settings.copied") : t("settings.copy")}
              </button>
            </span>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            className="glass-strong rounded-full px-4 py-2.5 text-sm font-medium disabled:opacity-60"
            type="button"
            disabled={oauthBusy}
            onClick={() => void generateOAuthClient()}
          >
            {oauthBusy ? t("common.working") : t("settings.oauthGenerate")}
          </button>
          {oauthClientId || oauthClientSecret ? (
            <button
              className="glass rounded-full px-4 py-2.5 text-sm"
              type="button"
              onClick={() => {
                setOauthClientId("");
                setOauthClientSecret("");
              }}
            >
              {t("settings.oauthClear")}
            </button>
          ) : null}
        </div>
      </section>

      <section className="glass rounded-3xl p-4 sm:p-5">
        <h2 className="text-lg font-medium">{t("settings.cliTitle")}</h2>
        <p className="mt-2 text-sm text-white/70">{t("settings.cliIntro")}</p>
        <ol className="mt-3 list-decimal space-y-2 ps-5 text-sm text-white/75">
          <li>{t("settings.cliStep1", { origin })}</li>
          <li>{t("settings.cliStep2")}</li>
        </ol>
        <p className="mt-4 break-all rounded-2xl bg-black/30 px-3 py-2.5 font-mono text-xs text-emerald-100">
          {t("settings.cliLogin", { origin })}
        </p>
        <p className="mt-2 break-all rounded-2xl bg-black/20 px-3 py-2.5 font-mono text-xs">{t("settings.cliList")}</p>
        <p className="mt-2 break-all rounded-2xl bg-black/20 px-3 py-2.5 font-mono text-xs">{t("settings.cliPull")}</p>
        <p className="mt-2 break-all rounded-2xl bg-black/20 px-3 py-2.5 font-mono text-xs">{t("settings.cliPush")}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            className="glass-strong rounded-full px-4 py-2.5 text-sm font-medium"
            type="button"
            onClick={() => void copy(t("settings.cliLogin", { origin }), "cli-login")}
          >
            {copied === "cli-login" ? t("settings.copied") : t("settings.copySnippet")}
          </button>
        </div>
      </section>

      <section className="glass rounded-3xl p-4 sm:p-5">
        <h2 className="mb-3 font-medium">{t("settings.pickClient")}</h2>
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
        {activeClient.cliCommand ? (
          <p className="mb-3 break-all rounded-2xl bg-black/20 px-3 py-2 font-mono text-xs">{activeClient.cliCommand}</p>
        ) : null}
        <pre className="overflow-auto rounded-2xl bg-black/25 p-4 text-xs">{activeClient.snippet}</pre>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            className="glass rounded-full px-4 py-2 text-sm"
            type="button"
            onClick={() => void copy(activeClient.snippet, "client")}
          >
            {copied === "client" ? t("settings.copied") : t("settings.copySnippet")}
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
        </div>
      </section>

      <section className="glass rounded-3xl p-4 sm:p-5">
        <button
          className="flex w-full items-center justify-between text-left font-medium"
          type="button"
          onClick={() => setShowStdio((v) => !v)}
        >
          {t("settings.stdioTitle")}
          <span className="text-sm text-white/50">{showStdio ? "−" : "+"}</span>
        </button>
        {showStdio ? (
          <div className="mt-4 space-y-3 border-t border-white/10 pt-4 text-sm text-white/65">
            <p>{t("settings.stdioHint")}</p>
            <p className="font-mono text-xs text-white/80">{stdio.loginCmd}</p>
            <pre className="overflow-auto rounded-2xl bg-black/25 p-3 text-xs">{stdio.mcpRemote}</pre>
            <button
              className="glass rounded-full px-4 py-2 text-sm"
              type="button"
              onClick={() => void copy(stdio.mcpRemote, "stdio")}
            >
              {copied === "stdio" ? t("settings.copied") : t("settings.copySnippet")}
            </button>
          </div>
        ) : null}
      </section>

      <section className="glass rounded-3xl p-4 sm:p-5">
        <h2 className="mb-3 font-medium">{t("settings.pullTitle")}</h2>
        <ol className="list-decimal space-y-2 ps-5 text-sm text-white/70">
          <li>{t("settings.fastStep2")}</li>
          <li>
            <Trans i18nKey="settings.step2" components={{ strong: <strong /> }} />
          </li>
        </ol>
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

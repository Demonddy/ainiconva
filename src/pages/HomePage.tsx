import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { DonateCta } from "../components/DonateCta";
import { LegalLinks } from "../components/LegalLinks";
import { useAuth } from "../hooks/useAuth";

export function HomePage() {
  const { user, loading, signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!loading && user) return <Navigate to="/library" replace />;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === "in") {
        await signIn(email.trim(), password);
      } else {
        const result = await signUp(email.trim(), password);
        if (result.needsConfirm) {
          setNotice("Check your email to confirm the account, then sign in.");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex h-full max-w-5xl flex-col justify-center overflow-y-auto px-4 py-10">
      <div className="grid items-center gap-8 md:grid-cols-2">
        <section>
          <p className="mb-3 text-sm uppercase tracking-[0.18em] text-white/60">Ainiconva</p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Your data, your conversations
          </h1>
          <p className="mt-4 max-w-md text-white/70">
            Gain control on Ainiconva&apos;s encrypted, secure, and reliable cloud — GitHub for AI
            conversations. Push, pull, keep, merge, and export sessions on your computer instantly,
            or continue in any AI model, even a local LLM, whenever you want.
          </p>
          <ul className="mt-6 space-y-2 text-sm text-white/60">
            <li>Encrypted cloud sessions with a glass chat UI</li>
            <li>Export portable files for Cursor, Claude, ChatGPT, or local LLMs</li>
            <li>Add to AI context via MCP or paste</li>
          </ul>
        </section>

        <form className="glass rounded-[32px] p-6" onSubmit={onSubmit}>
          <div className="mb-5 flex rounded-full bg-white/10 p-1 text-sm">
            <button
              type="button"
              className={`flex-1 rounded-full py-2 ${mode === "in" ? "bg-white/18" : "text-white/60"}`}
              onClick={() => setMode("in")}
            >
              Sign in
            </button>
            <button
              type="button"
              className={`flex-1 rounded-full py-2 ${mode === "up" ? "bg-white/18" : "text-white/60"}`}
              onClick={() => setMode("up")}
            >
              Create account
            </button>
          </div>
          <label className="mb-3 block text-sm">
            Email
            <input
              className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="mb-4 block text-sm">
            Password
            <input
              className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
              type="password"
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error ? <p className="mb-3 text-sm text-rose-200">{error}</p> : null}
          {notice ? <p className="mb-3 text-sm text-emerald-200">{notice}</p> : null}
          <button
            className="glass-strong w-full rounded-full py-3 text-sm font-medium disabled:opacity-60"
            disabled={busy || loading}
            type="submit"
          >
            {busy ? "Working…" : mode === "in" ? "Enter library" : "Create Ainiconva account"}
          </button>
          {mode === "up" ? (
            <p className="mt-3 text-center text-xs leading-relaxed text-white/50">
              By creating an account you acknowledge Ainiconva&apos;s{" "}
              <Link className="text-white/75 underline-offset-2 hover:underline" to="/privacy">
                Privacy Policy
              </Link>
              . We store your sessions so you can push, pull, and export them — not to train a
              model on them.
            </p>
          ) : (
            <p className="mt-3 text-center text-xs text-white/45">
              <Link className="underline-offset-2 hover:text-white/75 hover:underline" to="/privacy">
                Privacy Policy
              </Link>
            </p>
          )}
        </form>
      </div>
      <div className="mt-8">
        <DonateCta />
      </div>
      <LegalLinks className="mt-6 justify-center" />
    </div>
  );
}

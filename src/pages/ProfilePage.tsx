import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KeyRound, LogOut } from "lucide-react";
import { UserAvatar } from "../components/UserAvatar";
import { useAuth } from "../hooks/useAuth";
import {
  getProfile,
  getProfileStats,
  PREFERRED_CLIENTS,
  preferredClientLabel,
  updateProfile,
  type PreferredClient,
  type ProfileDraft,
  type ProfileStats,
} from "../lib/profile";
import type { ProfileRow } from "../lib/database.types";

const emptyDraft: ProfileDraft = {
  display_name: "",
  headline: "",
  bio: "",
  organization: "",
  preferred_client: "cursor",
  preferred_model: "",
};

export function ProfilePage() {
  const { user, signOut, updatePassword, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [draft, setDraft] = useState<ProfileDraft>(emptyDraft);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getProfile(), getProfileStats()])
      .then(([row, counts]) => {
        setProfile(row);
        setStats(counts);
        setDraft({
          display_name: row.display_name,
          headline: row.headline,
          bio: row.bio,
          organization: row.organization,
          preferred_client: row.preferred_client as PreferredClient,
          preferred_model: row.preferred_model,
        });
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Could not load profile");
      });
  }, []);

  async function onSave(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const saved = await updateProfile(draft);
      setProfile(saved);
      await refreshProfile();
      setNotice("Profile saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setBusy(false);
    }
  }

  async function onPassword(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await updatePassword(password);
      setPassword("");
      setConfirm("");
      setNotice("Password updated");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update password");
    } finally {
      setBusy(false);
    }
  }

  const name = draft.display_name.trim() || user?.email?.split("@")[0] || "Ainiconva user";

  return (
    <div className="space-y-3 pb-2 sm:space-y-4">
      <section className="glass rounded-3xl p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <UserAvatar name={name} email={user?.email} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-[0.16em] text-white/50">Account</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">{name}</h1>
            {draft.headline ? <p className="mt-1 text-sm text-white/75">{draft.headline}</p> : null}
            <p className="mt-2 text-sm text-white/55">
              {user?.email}
              {draft.organization ? ` · ${draft.organization}` : ""}
            </p>
            <p className="mt-1 text-xs text-white/45">
              Member since{" "}
              {profile?.created_at
                ? new Date(profile.created_at).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })
                : "—"}
              {` · ${preferredClientLabel(draft.preferred_client)}`}
              {draft.preferred_model ? ` · ${draft.preferred_model}` : ""}
            </p>
            {draft.bio ? <p className="mt-3 max-w-2xl text-sm text-white/70">{draft.bio}</p> : null}
          </div>
        </div>
      </section>

      {stats ? (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Sessions", value: stats.sessions },
            { label: "Kept", value: stats.kept },
            { label: "Messages", value: stats.messages },
            { label: "MCP tokens", value: stats.tokens },
          ].map((item) => (
            <div key={item.label} className="glass rounded-3xl px-4 py-4">
              <p className="text-2xl font-semibold tabular-nums">{item.value}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.12em] text-white/50">{item.label}</p>
            </div>
          ))}
        </section>
      ) : null}

      <form className="glass space-y-4 rounded-3xl p-4 sm:p-5" onSubmit={onSave}>
        <div>
          <h2 className="font-medium">Professional identity</h2>
          <p className="mt-1 text-sm text-white/60">
            Shown in Ainiconva when you push, pull, and continue encrypted sessions.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            Display name
            <input
              className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
              maxLength={80}
              value={draft.display_name}
              onChange={(e) => setDraft((d) => ({ ...d, display_name: e.target.value }))}
              required
            />
          </label>
          <label className="block text-sm">
            Organization
            <input
              className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
              maxLength={80}
              placeholder="Studio, team, or company"
              value={draft.organization}
              onChange={(e) => setDraft((d) => ({ ...d, organization: e.target.value }))}
            />
          </label>
        </div>
        <label className="block text-sm">
          Headline
          <input
            className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
            maxLength={120}
            placeholder="Staff engineer · AI tooling"
            value={draft.headline}
            onChange={(e) => setDraft((d) => ({ ...d, headline: e.target.value }))}
          />
        </label>
        <label className="block text-sm">
          About
          <textarea
            className="mt-1 min-h-[96px] w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
            maxLength={500}
            placeholder="How you use Ainiconva — research, product work, local models…"
            value={draft.bio}
            onChange={(e) => setDraft((d) => ({ ...d, bio: e.target.value }))}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            Primary AI client
            <select
              className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
              value={draft.preferred_client}
              onChange={(e) =>
                setDraft((d) => ({ ...d, preferred_client: e.target.value as PreferredClient }))
              }
            >
              {PREFERRED_CLIENTS.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            Default model
            <input
              className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
              maxLength={80}
              placeholder="gpt-4o, claude-sonnet, llama…"
              value={draft.preferred_model}
              onChange={(e) => setDraft((d) => ({ ...d, preferred_model: e.target.value }))}
            />
          </label>
        </div>
        <button className="glass-strong rounded-full px-5 py-2.5 text-sm disabled:opacity-60" disabled={busy} type="submit">
          Save profile
        </button>
      </form>

      <form className="glass space-y-4 rounded-3xl p-4 sm:p-5" onSubmit={onPassword}>
        <div>
          <h2 className="font-medium">Password</h2>
          <p className="mt-1 text-sm text-white/60">Updates the password for {user?.email}.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            New password
            <input
              className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <label className="block text-sm">
            Confirm
            <input
              className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </label>
        </div>
        <button className="glass-strong rounded-full px-5 py-2.5 text-sm disabled:opacity-60" disabled={busy} type="submit">
          <KeyRound className="mr-1 inline h-3.5 w-3.5" />
          Update password
        </button>
      </form>

      <section className="flex flex-wrap items-center gap-2">
        <Link className="glass rounded-full px-4 py-2 text-sm" to="/donate">
          Donate
        </Link>
        <Link className="glass rounded-full px-4 py-2 text-sm" to="/privacy">
          Privacy
        </Link>
        <Link className="glass rounded-full px-4 py-2 text-sm" to="/settings">
          MCP tokens
        </Link>
        <button
          type="button"
          className="glass rounded-full px-4 py-2 text-sm"
          onClick={async () => {
            await signOut();
            navigate("/");
          }}
        >
          <LogOut className="mr-1 inline h-3.5 w-3.5" />
          Sign out
        </button>
      </section>

      {error ? <p className="text-sm text-rose-200">{error}</p> : null}
      {notice ? <p className="text-sm text-emerald-200">{notice}</p> : null}
    </div>
  );
}

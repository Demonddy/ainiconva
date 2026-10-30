import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KeyRound, LogOut, Shield } from "lucide-react";
import { PasswordInput } from "../components/PasswordInput";
import { PasswordRequirements } from "../components/PasswordRequirements";
import { isStrongPassword, PASSWORD_MIN_LENGTH } from "../lib/passwordPolicy";
import { useIsOperator } from "../hooks/useIsOperator";
import { useTranslation } from "react-i18next";
import { UserAvatar } from "../components/UserAvatar";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { DarkSelect } from "../components/DarkSelect";
import { useAuth } from "../hooks/useAuth";
import { isReauthRequired } from "../lib/authOtp";
import { supabase } from "../lib/supabase";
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
import { MfaEnroll } from "../components/MfaEnroll";

const emptyDraft: ProfileDraft = {
  display_name: "",
  headline: "",
  bio: "",
  organization: "",
  preferred_client: "cursor",
  preferred_model: "",
};

export function ProfilePage() {
  const { t, i18n } = useTranslation();
  const { user, signOut, updatePassword, refreshProfile } = useAuth();
  const isOperator = useIsOperator();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [draft, setDraft] = useState<ProfileDraft>(emptyDraft);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mfaEnabled, setMfaEnabled] = useState<boolean | null>(null);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaEnrolling, setMfaEnrolling] = useState(false);

  async function refreshMfaStatus() {
    const { data } = await supabase.auth.mfa.listFactors();
    const verified = data?.totp.find((factor) => factor.status === "verified");
    setMfaEnabled(Boolean(verified));
    setMfaFactorId(verified?.id ?? null);
  }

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
        setError(err instanceof Error ? err.message : t("errors.couldNotLoadProfile"));
      });
    void refreshMfaStatus();
  }, [t]);

  async function onDisableMfa() {
    if (!mfaFactorId) return;
    if (!window.confirm(t("mfa.profileDisableConfirm"))) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { error: unenrollError } = await supabase.auth.mfa.unenroll({ factorId: mfaFactorId });
      if (unenrollError) throw unenrollError;
      await refreshMfaStatus();
      setNotice(t("mfa.profileDisabled"));
    } catch {
      setError(t("mfa.profileDisableFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function onSave(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const saved = await updateProfile(draft);
      setProfile(saved);
      await refreshProfile();
      setNotice(t("profile.saved"));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("errors.couldNotSaveProfile"));
    } finally {
      setBusy(false);
    }
  }

  async function onPassword(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setError(t("errors.passwordsMismatch"));
      return;
    }
    if (!isStrongPassword(password, user?.email ?? "")) {
      setError(t("errors.weakPassword"));
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await updatePassword(password);
      setPassword("");
      setConfirm("");
      setNotice(t("profile.passwordUpdated"));
    } catch (err) {
      if (isReauthRequired(err)) {
        try {
          await supabase.auth.reauthenticate();
        } catch {
          /* page still collects the code */
        }
        navigate("/auth/reauthenticate?next=/profile");
        return;
      }
      setError(err instanceof Error ? err.message : t("errors.couldNotUpdatePassword"));
    } finally {
      setBusy(false);
    }
  }

  async function onEmail(event: React.FormEvent) {
    event.preventDefault();
    const next = newEmail.trim();
    if (!next || next === user?.email) {
      setError(t("errors.emailUnchanged"));
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { error: updateError } = await supabase.auth.updateUser(
        { email: next },
        { emailRedirectTo: `${window.location.origin}/auth/change-email` },
      );
      if (updateError) throw updateError;
      setNewEmail("");
      setNotice(t("auth.flows.email_change.sent"));
    } catch (err) {
      if (isReauthRequired(err)) {
        try {
          await supabase.auth.reauthenticate();
        } catch {
          /* page still collects the code */
        }
        navigate("/auth/reauthenticate?next=/profile");
        return;
      }
      setError(err instanceof Error ? err.message : t("errors.couldNotUpdateEmail"));
    } finally {
      setBusy(false);
    }
  }

  const name = draft.display_name.trim() || user?.email?.split("@")[0] || t("profile.fallbackName");

  return (
    <div className="space-y-3 pb-2 sm:space-y-4">
      <section className="glass rounded-3xl p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <UserAvatar name={name} email={user?.email} size="lg" />
          <div className="min-w-0 flex-1 overflow-hidden">
            <p className="text-xs uppercase tracking-[0.16em] text-white/50">{t("profile.account")}</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{name}</h1>
            {draft.headline ? (
              <p className="mt-1 text-sm text-white/75 [overflow-wrap:anywhere]">{draft.headline}</p>
            ) : null}
            <p className="mt-2 truncate text-sm text-white/55" title={user?.email ?? undefined}>
              {user?.email}
              {draft.organization ? ` · ${draft.organization}` : ""}
            </p>
            <p className="mt-1 text-xs text-white/45">
              {t("profile.memberSince", {
                date: profile?.created_at
                  ? new Date(profile.created_at).toLocaleDateString(i18n.language, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })
                  : "—",
              })}
              {` · ${preferredClientLabel(draft.preferred_client, t)}`}
              {draft.preferred_model ? ` · ${draft.preferred_model}` : ""}
            </p>
            {draft.bio ? <p className="mt-3 max-w-2xl text-sm text-white/70">{draft.bio}</p> : null}
          </div>
        </div>
      </section>

      {stats ? (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: t("profile.stats.sessions"), value: stats.sessions },
            { label: t("profile.stats.kept"), value: stats.kept },
            { label: t("profile.stats.messages"), value: stats.messages },
            { label: t("profile.stats.tokens"), value: stats.tokens },
          ].map((item) => (
            <div key={item.label} className="glass rounded-3xl px-4 py-4">
              <p className="text-2xl font-semibold tabular-nums">{item.value}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.12em] text-white/50">{item.label}</p>
            </div>
          ))}
        </section>
      ) : null}

      <section className="glass space-y-3 rounded-3xl p-4 sm:p-5">
        <div>
          <h2 className="font-medium">{t("language.label")}</h2>
          <p className="mt-1 text-sm text-white/60">{t("profile.languageHint")}</p>
        </div>
        <LanguageSwitcher />
      </section>

      <form className="glass space-y-4 rounded-3xl p-4 sm:p-5" onSubmit={onSave}>
        <div>
          <h2 className="font-medium">{t("profile.identityTitle")}</h2>
          <p className="mt-1 text-sm text-white/60">{t("profile.identityHint")}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            {t("profile.displayName")}
            <input
              className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
              maxLength={80}
              value={draft.display_name}
              onChange={(e) => setDraft((d) => ({ ...d, display_name: e.target.value }))}
              required
            />
          </label>
          <label className="block text-sm">
            {t("profile.organization")}
            <input
              className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
              maxLength={80}
              placeholder={t("profile.orgPlaceholder")}
              value={draft.organization}
              onChange={(e) => setDraft((d) => ({ ...d, organization: e.target.value }))}
            />
          </label>
        </div>
        <label className="block text-sm">
          {t("profile.headline")}
          <input
            className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
            maxLength={120}
            placeholder={t("profile.headlinePlaceholder")}
            value={draft.headline}
            onChange={(e) => setDraft((d) => ({ ...d, headline: e.target.value }))}
          />
        </label>
        <label className="block text-sm">
          {t("profile.about")}
          <textarea
            className="mt-1 min-h-[96px] w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
            maxLength={500}
            placeholder={t("profile.aboutPlaceholder")}
            value={draft.bio}
            onChange={(e) => setDraft((d) => ({ ...d, bio: e.target.value }))}
          />
        </label>
        <div className="relative z-10 grid gap-3 sm:grid-cols-2">
          <label className="block min-w-0 text-sm">
            {t("profile.client")}
            <DarkSelect
              ariaLabel={t("profile.client")}
              value={draft.preferred_client}
              options={PREFERRED_CLIENTS.map((client) => ({
                value: client.id,
                label: t(`profile.clients.${client.id}`),
              }))}
              onChange={(value) =>
                setDraft((d) => ({ ...d, preferred_client: value as PreferredClient }))
              }
            />
          </label>
          <label className="block text-sm">
            {t("profile.model")}
            <input
              className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
              maxLength={80}
              placeholder={t("profile.modelPlaceholder")}
              value={draft.preferred_model}
              onChange={(e) => setDraft((d) => ({ ...d, preferred_model: e.target.value }))}
            />
          </label>
        </div>
        <button className="glass-strong rounded-full px-5 py-2.5 text-sm disabled:opacity-60" disabled={busy} type="submit">
          {t("profile.save")}
        </button>
      </form>

      <section className="glass space-y-3 rounded-3xl p-4 sm:p-5">
        <h2 className="flex items-center gap-2 font-medium">
          <Shield className="h-4 w-4 text-sky-200/90" />
          {t("mfa.profileTitle")}
        </h2>
        <p className="text-sm leading-relaxed text-white/65">{t("mfa.profileBody")}</p>
        {mfaEnabled === null ? (
          <p className="text-sm text-white/55">{t("common.loading")}</p>
        ) : mfaEnrolling ? (
          <MfaEnroll
            inline
            allowSkip
            onSkip={() => setMfaEnrolling(false)}
            onEnrolled={() => {
              void refreshMfaStatus();
              setMfaEnrolling(false);
              setNotice(t("mfa.profileEnabled"));
            }}
          />
        ) : mfaEnabled ? (
          <>
            <p className="text-sm text-emerald-200/90">{t("mfa.profileEnabled")}</p>
            <button
              type="button"
              className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 hover:bg-white/10 disabled:opacity-60"
              disabled={busy}
              onClick={() => void onDisableMfa()}
            >
              {t("mfa.profileDisableCta")}
            </button>
          </>
        ) : (
          <>
            <p className="text-sm text-white/55">{t("mfa.profileDisabled")}</p>
            <button
              type="button"
              className="glass-strong rounded-full px-4 py-2 text-sm disabled:opacity-60"
              disabled={busy}
              onClick={() => setMfaEnrolling(true)}
            >
              {t("mfa.profileEnableCta")}
            </button>
          </>
        )}
      </section>

      <form className="glass space-y-4 rounded-3xl p-4 sm:p-5" onSubmit={onEmail}>
        <div>
          <h2 className="font-medium">{t("auth.flows.email_change.profileTitle")}</h2>
          <p className="mt-1 text-sm leading-relaxed text-white/65">{t("auth.flows.email_change.profileBody")}</p>
          <p className="mt-1 min-w-0 truncate text-sm text-white/55" title={user?.email ?? undefined}>
            {user?.email}
          </p>
        </div>
        <label className="block text-sm">
          {t("auth.flows.email_change.newEmail")}
          <input
            className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
            type="email"
            autoComplete="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            required
          />
        </label>
        <button className="glass-strong rounded-full px-5 py-2.5 text-sm disabled:opacity-60" disabled={busy} type="submit">
          {t("auth.flows.email_change.profileCta")}
        </button>
      </form>

      <form className="glass space-y-4 rounded-3xl p-4 sm:p-5" onSubmit={onPassword}>
        <div>
          <h2 className="font-medium">{t("profile.passwordTitle")}</h2>
          <p className="mt-1 text-sm leading-relaxed text-white/65">{t("profile.passwordHint")}</p>
          <p className="mt-1 min-w-0 truncate text-sm text-white/55" title={user?.email ?? undefined}>
            {user?.email}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            {t("profile.newPassword")}
            <PasswordInput
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              minLength={PASSWORD_MIN_LENGTH}
              required
            />
          </label>
          <label className="block text-sm">
            {t("profile.confirm")}
            <PasswordInput
              value={confirm}
              onChange={setConfirm}
              autoComplete="new-password"
              minLength={PASSWORD_MIN_LENGTH}
              required
            />
          </label>
        </div>
        <PasswordRequirements password={password} email={user?.email ?? ""} />
        <button className="glass-strong rounded-full px-5 py-2.5 text-sm disabled:opacity-60" disabled={busy} type="submit">
          <KeyRound className="me-1 inline h-3.5 w-3.5" />
          {t("profile.updatePassword")}
        </button>
      </form>

      <section className="flex flex-wrap items-center gap-2">
        {isOperator ? (
          <Link className="glass rounded-full px-4 py-2 text-sm" to="/admin">
            <Shield className="me-1 inline h-3.5 w-3.5" />
            {t("nav.admin")}
          </Link>
        ) : null}
        <Link className="glass rounded-full px-4 py-2 text-sm" to="/donate">
          {t("nav.donate")}
        </Link>
        <Link className="glass rounded-full px-4 py-2 text-sm" to="/privacy">
          {t("nav.privacy")}
        </Link>
        <Link className="glass rounded-full px-4 py-2 text-sm" to="/settings">
          {t("profile.mcpTokens")}
        </Link>
        <button
          type="button"
          className="glass rounded-full px-4 py-2 text-sm"
          onClick={async () => {
            await signOut();
            navigate("/");
          }}
        >
          <LogOut className="me-1 inline h-3.5 w-3.5" />
          {t("nav.signOut")}
        </button>
      </section>

      {error ? <p className="text-sm text-rose-200">{error}</p> : null}
      {notice ? <p className="text-sm text-emerald-200">{notice}</p> : null}
    </div>
  );
}

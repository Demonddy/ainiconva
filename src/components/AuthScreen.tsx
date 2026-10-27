import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { BrandLockup } from "./BrandMark";

export function AuthScreen({
  title,
  body,
  children,
}: {
  title: string;
  body?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="safe-top safe-bottom mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-3">
        <Link className="glass inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm" to="/">
          <ArrowLeft className="h-4 w-4" />
          {t("common.backHome")}
        </Link>
        <LanguageSwitcher compact />
      </div>
      <section className="glass rounded-[32px] p-6 sm:p-8">
        <BrandLockup size="sm" />
        <h1 className="mt-4 text-2xl font-semibold">{title}</h1>
        {body ? <p className="mt-3 text-sm leading-relaxed text-white/70">{body}</p> : null}
        <div className="mt-5">{children}</div>
      </section>
    </div>
  );
}

export function AuthOtpInput({
  value,
  onChange,
  label,
  autoComplete = "one-time-code",
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  autoComplete?: string;
}) {
  return (
    <label className="block text-sm">
      {label}
      <input
        className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 tracking-[0.28em] outline-none"
        inputMode="numeric"
        autoComplete={autoComplete}
        maxLength={8}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ""))}
        required
      />
    </label>
  );
}

export function AuthEmailInput({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  return (
    <label className="block text-sm">
      {label}
      <input
        className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
        type="email"
        autoComplete="email"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
      />
    </label>
  );
}

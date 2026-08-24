import { type FormEvent, type ReactNode } from "react";
import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";

export function AdminPageHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header className="mb-4">
      <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
      <p className="mt-1 text-sm text-white/60">{subtitle}</p>
    </header>
  );
}

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <article className="glass rounded-3xl p-4">
      <p className="text-xs uppercase tracking-[0.12em] text-white/45">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
      {hint ? <p className="mt-1 text-xs text-white/50">{hint}</p> : null}
    </article>
  );
}

export function AdminSearch({
  value,
  onChange,
  onSubmit,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder: string;
}) {
  function handle(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }
  return (
    <form className="relative" onSubmit={handle}>
      <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
      <input
        className="w-full rounded-2xl border border-white/20 bg-white/10 py-2.5 ps-9 pe-3 text-sm outline-none"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </form>
  );
}

export function AdminTable({ children }: { children: ReactNode }) {
  return (
    <div className="glass overflow-hidden rounded-3xl">
      <div className="admin-table-wrap overflow-x-auto">{children}</div>
    </div>
  );
}

export function AdminPager({
  offset,
  limit,
  total,
  onPage,
}: {
  offset: number;
  limit: number;
  total: number;
  onPage: (nextOffset: number) => void;
}) {
  const { t } = useTranslation();
  const start = total === 0 ? 0 : offset + 1;
  const end = Math.min(offset + limit, total);
  return (
    <div className="mt-3 flex items-center justify-between gap-3 text-xs text-white/55">
      <p>{t("admin.pager", { start, end, total })}</p>
      <div className="flex gap-2">
        <button
          type="button"
          className="glass rounded-full px-3 py-1.5 disabled:opacity-40"
          disabled={offset <= 0}
          onClick={() => onPage(Math.max(0, offset - limit))}
        >
          {t("admin.prev")}
        </button>
        <button
          type="button"
          className="glass rounded-full px-3 py-1.5 disabled:opacity-40"
          disabled={offset + limit >= total}
          onClick={() => onPage(offset + limit)}
        >
          {t("admin.next")}
        </button>
      </div>
    </div>
  );
}

export function StatusPill({ value }: { value: string }) {
  const tone =
    value === "blocked" || value === "archived"
      ? "bg-rose-400/15 text-rose-100"
      : value === "kept"
        ? "bg-amber-400/15 text-amber-100"
        : value === "active" || value === "operator"
          ? "bg-emerald-400/15 text-emerald-100"
          : "bg-white/10 text-white/70";
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${tone}`}>{value}</span>;
}

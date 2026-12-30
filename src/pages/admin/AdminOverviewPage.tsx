import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../../components/Toast";
import { fetchAdminOverview, formatAdminCount, type AdminOverview } from "../../lib/admin";
import { AdminPageHeader, StatCard } from "./adminUi";
import { AdminSkeleton } from "../../components/Skeleton";

function BarChart({
  days,
  accountsLabel,
  sessionsLabel,
}: {
  days: AdminOverview["daily"];
  accountsLabel: string;
  sessionsLabel: string;
}) {
  const max = Math.max(1, ...days.map((d) => Math.max(d.accounts, d.sessions)));
  return (
    <div className="glass rounded-3xl p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium">{accountsLabel} / {sessionsLabel}</h2>
        <div className="flex gap-3 text-[11px] text-white/50">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-sky-300" />
            {accountsLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-violet-300" />
            {sessionsLabel}
          </span>
        </div>
      </div>
      <div className="flex h-36 items-end gap-1.5 sm:gap-2">
        {days.map((day) => (
          <div key={day.day} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <div className="flex h-28 w-full items-end justify-center gap-0.5">
              <div
                className="w-1/2 rounded-t-md bg-sky-300/80"
                style={{ height: `${Math.max(4, (day.accounts / max) * 100)}%` }}
                title={`${day.day}: ${day.accounts}`}
              />
              <div
                className="w-1/2 rounded-t-md bg-violet-300/80"
                style={{ height: `${Math.max(4, (day.sessions / max) * 100)}%` }}
                title={`${day.day}: ${day.sessions}`}
              />
            </div>
            <span className="text-[10px] text-white/40">{day.day.slice(5)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminOverviewPage() {
  const { t } = useTranslation();
  const { showError } = useToast();
  const [data, setData] = useState<AdminOverview | null>(null);

  useEffect(() => {
    fetchAdminOverview()
      .then(setData)
      .catch((err: unknown) => showError(err, "admin.errors.load"));
  }, [showError]);

  if (!data) {
    return <AdminSkeleton />;
  }

  const platformMax = Math.max(1, ...data.platforms.map((p) => p.count));

  return (
    <div className="space-y-4 pb-4">
      <AdminPageHeader title={t("admin.overview.title")} subtitle={t("admin.overview.subtitle")} />

      <p className="rounded-2xl bg-white/6 px-3 py-2 text-xs text-white/55">{t("admin.privacyNote")}</p>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label={t("admin.overview.accounts")}
          value={formatAdminCount(data.accounts.total)}
          hint={t("admin.overview.new7d", { count: data.accounts.last_7d })}
        />
        <StatCard
          label={t("admin.overview.sessions")}
          value={formatAdminCount(data.sessions.total)}
          hint={t("admin.overview.new7d", { count: data.sessions.last_7d })}
        />
        <StatCard label={t("admin.overview.messages")} value={formatAdminCount(data.messages.total)} />
        <StatCard
          label={t("admin.overview.tokens")}
          value={formatAdminCount(data.tokens.active)}
          hint={t("admin.overview.tokensUsed", { count: data.tokens.used_7d })}
        />
        <StatCard label={t("admin.overview.shared")} value={formatAdminCount(data.sessions.shared)} />
        <StatCard label={t("admin.overview.kept")} value={formatAdminCount(data.sessions.kept)} />
        <StatCard label={t("admin.overview.blocked")} value={formatAdminCount(data.accounts.blocked)} />
        <StatCard
          label={t("admin.overview.encryption")}
          value={data.encryption.master_key_present ? t("admin.overview.encryptionOn") : t("admin.overview.encryptionOff")}
          hint={t("admin.overview.userKeys", { count: data.encryption.user_keys })}
        />
      </div>

      <BarChart
        days={data.daily}
        accountsLabel={t("admin.overview.accounts")}
        sessionsLabel={t("admin.overview.sessions")}
      />

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="glass rounded-3xl p-4 sm:p-5">
          <h2 className="text-sm font-medium">{t("admin.overview.statusMix")}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {[
              ["active", data.sessions.active],
              ["kept", data.sessions.kept],
              ["archived", data.sessions.archived],
            ].map(([key, count]) => (
              <li key={String(key)} className="flex items-center justify-between text-white/70">
                <span className="capitalize">{t(`admin.status.${key}`)}</span>
                <span className="tabular-nums text-white">{formatAdminCount(Number(count))}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="glass rounded-3xl p-4 sm:p-5">
          <h2 className="text-sm font-medium">{t("admin.overview.platforms")}</h2>
          <ul className="mt-3 space-y-2">
            {data.platforms.length === 0 ? (
              <li className="text-sm text-white/50">{t("admin.empty")}</li>
            ) : (
              data.platforms.map((row) => (
                <li key={row.platform}>
                  <div className="mb-1 flex justify-between text-sm text-white/70">
                    <span>{row.platform}</span>
                    <span className="tabular-nums">{formatAdminCount(row.count)}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-violet-300/80"
                      style={{ width: `${(row.count / platformMax) * 100}%` }}
                    />
                  </div>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}

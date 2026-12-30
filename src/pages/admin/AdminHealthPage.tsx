import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../../components/Toast";
import { fetchAdminHealth, formatAdminCount, formatAdminDate, type AdminHealth } from "../../lib/admin";
import { AdminPageHeader, AdminTable, StatCard, StatusPill } from "./adminUi";
import { AdminSkeleton } from "../../components/Skeleton";

export function AdminHealthPage() {
  const { t, i18n } = useTranslation();
  const { showError } = useToast();
  const [data, setData] = useState<AdminHealth | null>(null);

  useEffect(() => {
    fetchAdminHealth()
      .then(setData)
      .catch((err: unknown) => showError(err, "admin.errors.load"));
  }, [showError]);

  if (!data) {
    return <AdminSkeleton />;
  }

  const keysCoverage =
    data.encryption.accounts === 0
      ? 100
      : Math.round((data.encryption.user_keys / data.encryption.accounts) * 100);

  return (
    <div className="space-y-4 pb-4">
      <AdminPageHeader title={t("admin.health.title")} subtitle={t("admin.health.subtitle")} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard
          label={t("admin.health.masterKey")}
          value={data.encryption.master_key_present ? t("admin.overview.encryptionOn") : t("admin.overview.encryptionOff")}
        />
        <StatCard
          label={t("admin.health.userKeys")}
          value={formatAdminCount(data.encryption.user_keys)}
          hint={t("admin.health.coverage", { percent: keysCoverage })}
        />
        <StatCard label={t("admin.health.hotBuckets")} value={formatAdminCount(data.rate_limits.length)} />
      </div>
      <AdminTable>
        <table className="admin-table">
          <thead>
            <tr>
              <th>{t("admin.health.bucket")}</th>
              <th>{t("admin.health.hits")}</th>
              <th>{t("admin.health.window")}</th>
              <th>{t("admin.col.status")}</th>
            </tr>
          </thead>
          <tbody>
            {data.rate_limits.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-white/50">
                  {t("admin.empty")}
                </td>
              </tr>
            ) : (
              data.rate_limits.map((row) => (
                <tr key={row.bucket}>
                  <td className="font-mono text-xs break-all">{row.bucket}</td>
                  <td className="tabular-nums">{formatAdminCount(row.hit_count)}</td>
                  <td className="text-xs text-white/60">{formatAdminDate(row.window_start, i18n.language)}</td>
                  <td>
                    <StatusPill
                      value={row.hit_count >= 40 ? t("admin.health.hot") : t("admin.health.ok")}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </AdminTable>
    </div>
  );
}

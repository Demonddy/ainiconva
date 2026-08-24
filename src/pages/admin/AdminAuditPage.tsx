import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../../components/Toast";
import { fetchAdminAudit, formatAdminDate, type AdminAuditRow } from "../../lib/admin";
import { AdminPageHeader, AdminPager, AdminTable } from "./adminUi";

const PAGE = 50;

export function AdminAuditPage() {
  const { t, i18n } = useTranslation();
  const { showError } = useToast();
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<AdminAuditRow[]>([]);

  useEffect(() => {
    fetchAdminAudit(offset, PAGE)
      .then((page) => {
        setRows(page.items ?? []);
        setTotal(page.total ?? 0);
      })
      .catch((err: unknown) => showError(err, "admin.errors.load"));
  }, [offset, showError]);

  return (
    <div className="space-y-4 pb-4">
      <AdminPageHeader title={t("admin.audit.title")} subtitle={t("admin.audit.subtitle")} />
      <AdminTable>
        <table className="admin-table">
          <thead>
            <tr>
              <th>{t("admin.audit.when")}</th>
              <th>{t("admin.audit.actor")}</th>
              <th>{t("admin.audit.action")}</th>
              <th>{t("admin.audit.target")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-white/50">
                  {t("admin.empty")}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id}>
                  <td className="whitespace-nowrap text-xs text-white/65">
                    {formatAdminDate(row.created_at, i18n.language)}
                  </td>
                  <td className="text-sm">{row.actor_email ?? "—"}</td>
                  <td className="font-mono text-xs">{row.action}</td>
                  <td className="text-xs text-white/60">
                    <p>
                      {row.target_type}
                      {row.target_id ? ` · ${row.target_id.slice(0, 8)}` : ""}
                    </p>
                    {row.detail && Object.keys(row.detail).length > 0 ? (
                      <p className="truncate text-white/40">{JSON.stringify(row.detail)}</p>
                    ) : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </AdminTable>
      <AdminPager offset={offset} limit={PAGE} total={total} onPage={setOffset} />
    </div>
  );
}

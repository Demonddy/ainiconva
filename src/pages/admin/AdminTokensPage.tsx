import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../../components/Toast";
import {
  fetchAdminTokens,
  formatAdminDate,
  revokeAdminToken,
  type AdminTokenRow,
} from "../../lib/admin";
import { AdminPageHeader, AdminPager, AdminSearch, AdminTable, StatusPill } from "./adminUi";

const PAGE = 40;

export function AdminTokensPage() {
  const { t, i18n } = useTranslation();
  const { showError, showSuccess } = useToast();
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<AdminTokenRow[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load(nextQuery = applied, nextOffset = offset) {
    const page = await fetchAdminTokens(nextQuery, nextOffset, PAGE);
    setRows(page.items ?? []);
    setTotal(page.total ?? 0);
  }

  useEffect(() => {
    load().catch((err: unknown) => showError(err, "admin.errors.load"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applied, offset]);

  async function onRevoke(row: AdminTokenRow) {
    setBusyId(row.id);
    try {
      await revokeAdminToken(row.id);
      await load();
      showSuccess(t("admin.tokens.revoked"));
    } catch (err) {
      showError(err, "admin.errors.action");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4 pb-4">
      <AdminPageHeader title={t("admin.tokens.title")} subtitle={t("admin.tokens.subtitle")} />
      <AdminSearch
        value={query}
        onChange={setQuery}
        placeholder={t("admin.tokens.search")}
        onSubmit={() => {
          setOffset(0);
          setApplied(query.trim());
        }}
      />
      <AdminTable>
        <table className="admin-table">
          <thead>
            <tr>
              <th>{t("admin.tokens.token")}</th>
              <th>{t("admin.tokens.owner")}</th>
              <th>{t("admin.col.status")}</th>
              <th>{t("admin.tokens.used")}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-white/50">
                  {t("admin.empty")}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <p className="font-medium text-white">{row.name}</p>
                    <p className="font-mono text-[11px] text-white/45">{row.token_prefix}…</p>
                  </td>
                  <td className="text-sm text-white/70">{row.email}</td>
                  <td>
                    <StatusPill value={row.revoked_at ? t("admin.status.revoked") : t("admin.status.active")} />
                  </td>
                  <td className="text-xs text-white/65">
                    <p>{t("admin.tokens.lastUsed", { date: formatAdminDate(row.last_used_at, i18n.language) })}</p>
                    <p>{t("admin.tokens.created", { date: formatAdminDate(row.created_at, i18n.language) })}</p>
                  </td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="glass rounded-full px-3 py-1.5 text-xs disabled:opacity-40"
                      disabled={Boolean(row.revoked_at) || busyId === row.id}
                      onClick={() => void onRevoke(row)}
                    >
                      {t("admin.tokens.revoke")}
                    </button>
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

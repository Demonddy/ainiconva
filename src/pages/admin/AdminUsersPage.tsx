import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../../components/Toast";
import { useAuth } from "../../hooks/useAuth";
import {
  fetchAdminUsers,
  formatAdminCount,
  formatAdminDate,
  setUserBlocked,
  type AdminUserRow,
} from "../../lib/admin";
import { AdminPageHeader, AdminPager, AdminSearch, AdminTable, StatusPill } from "./adminUi";

const PAGE = 40;

export function AdminUsersPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { showError, showSuccess } = useToast();
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [reason, setReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load(nextQuery = applied, nextOffset = offset) {
    const page = await fetchAdminUsers(nextQuery, nextOffset, PAGE);
    setRows(page.items ?? []);
    setTotal(page.total ?? 0);
  }

  useEffect(() => {
    load().catch((err: unknown) => showError(err, "admin.errors.load"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applied, offset]);

  async function toggleBlock(row: AdminUserRow) {
    setBusyId(row.id);
    try {
      await setUserBlocked(row.id, !row.blocked, reason);
      setReason("");
      await load();
      showSuccess(row.blocked ? t("admin.users.unblocked") : t("admin.users.blocked"));
    } catch (err) {
      showError(err, "admin.errors.action");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4 pb-4">
      <AdminPageHeader title={t("admin.users.title")} subtitle={t("admin.users.subtitle")} />
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <AdminSearch
          value={query}
          onChange={setQuery}
          placeholder={t("admin.users.search")}
          onSubmit={() => {
            setOffset(0);
            setApplied(query.trim());
          }}
        />
        <input
          className="rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 text-sm outline-none"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder={t("admin.users.reason")}
          maxLength={280}
        />
      </div>
      <AdminTable>
        <table className="admin-table">
          <thead>
            <tr>
              <th>{t("admin.users.account")}</th>
              <th>{t("admin.users.activity")}</th>
              <th>{t("admin.users.usage")}</th>
              <th>{t("admin.col.status")}</th>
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
                    <p className="font-medium text-white">{row.display_name || row.email || row.id}</p>
                    <p className="text-xs text-white/50">{row.email}</p>
                    {row.organization ? <p className="text-xs text-white/40">{row.organization}</p> : null}
                  </td>
                  <td className="text-xs text-white/65">
                    <p>{t("admin.users.joined", { date: formatAdminDate(row.created_at, i18n.language) })}</p>
                    <p>{t("admin.users.lastSeen", { date: formatAdminDate(row.last_sign_in_at, i18n.language) })}</p>
                    <p>{row.preferred_client}</p>
                  </td>
                  <td className="text-xs tabular-nums text-white/70">
                    {t("admin.users.counts", {
                      sessions: formatAdminCount(row.session_count),
                      messages: formatAdminCount(row.message_count),
                      tokens: formatAdminCount(row.token_count),
                    })}
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {row.is_operator ? <StatusPill value={t("admin.status.operator")} /> : null}
                      {row.blocked ? <StatusPill value={t("admin.status.blocked")} /> : <StatusPill value={t("admin.status.active")} />}
                      {!row.email_confirmed ? <StatusPill value={t("admin.users.unconfirmed")} /> : null}
                    </div>
                  </td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="glass rounded-full px-3 py-1.5 text-xs disabled:opacity-40"
                      disabled={busyId === row.id || row.is_operator || row.id === user?.id}
                      onClick={() => void toggleBlock(row)}
                    >
                      {row.blocked ? t("admin.users.unblock") : t("admin.users.block")}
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

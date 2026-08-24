import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../../components/Toast";
import {
  fetchAdminSessions,
  formatAdminCount,
  formatAdminDate,
  revokeAdminShare,
  setAdminSessionStatus,
  shortId,
  type AdminSessionRow,
} from "../../lib/admin";
import { AdminPageHeader, AdminPager, AdminSearch, AdminTable, StatusPill } from "./adminUi";

const PAGE = 40;

export function AdminSessionsPage() {
  const { t, i18n } = useTranslation();
  const { showError, showSuccess } = useToast();
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<AdminSessionRow[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load(nextQuery = applied, nextOffset = offset) {
    const page = await fetchAdminSessions(nextQuery, nextOffset, PAGE);
    setRows(page.items ?? []);
    setTotal(page.total ?? 0);
  }

  useEffect(() => {
    load().catch((err: unknown) => showError(err, "admin.errors.load"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applied, offset]);

  async function onRevokeShare(row: AdminSessionRow) {
    setBusyId(row.id);
    try {
      await revokeAdminShare(row.id);
      await load();
      showSuccess(t("admin.sessions.shareRevoked"));
    } catch (err) {
      showError(err, "admin.errors.action");
    } finally {
      setBusyId(null);
    }
  }

  async function onArchive(row: AdminSessionRow) {
    setBusyId(row.id);
    try {
      await setAdminSessionStatus(row.id, row.status === "archived" ? "active" : "archived");
      await load();
      showSuccess(row.status === "archived" ? t("admin.sessions.restored") : t("admin.sessions.archived"));
    } catch (err) {
      showError(err, "admin.errors.action");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4 pb-4">
      <AdminPageHeader title={t("admin.sessions.title")} subtitle={t("admin.sessions.subtitle")} />
      <AdminSearch
        value={query}
        onChange={setQuery}
        placeholder={t("admin.sessions.search")}
        onSubmit={() => {
          setOffset(0);
          setApplied(query.trim());
        }}
      />
      <AdminTable>
        <table className="admin-table">
          <thead>
            <tr>
              <th>{t("admin.sessions.session")}</th>
              <th>{t("admin.sessions.owner")}</th>
              <th>{t("admin.col.status")}</th>
              <th>{t("admin.sessions.meta")}</th>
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
                    <p className="font-medium text-white">{row.title}</p>
                    <p className="font-mono text-[11px] text-white/40">
                      {row.slug} · {shortId(row.id)}
                    </p>
                  </td>
                  <td>
                    <p className="text-sm">{row.display_name || row.email}</p>
                    <p className="text-xs text-white/45">{row.email}</p>
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      <StatusPill value={t(`admin.status.${row.status}`, { defaultValue: row.status })} />
                      {row.has_share ? <StatusPill value={t("admin.sessions.shared")} /> : null}
                      {row.kept ? <StatusPill value={t("admin.status.kept")} /> : null}
                    </div>
                  </td>
                  <td className="text-xs text-white/65">
                    <p>
                      {row.source_platform}
                      {row.source_model ? ` · ${row.source_model}` : ""}
                    </p>
                    <p>{t("admin.sessions.messages", { count: formatAdminCount(row.message_count) })}</p>
                    <p>{formatAdminDate(row.updated_at, i18n.language)}</p>
                  </td>
                  <td className="text-end">
                    <div className="flex flex-col items-end gap-1">
                      {row.has_share ? (
                        <button
                          type="button"
                          className="glass rounded-full px-3 py-1.5 text-xs disabled:opacity-40"
                          disabled={busyId === row.id}
                          onClick={() => void onRevokeShare(row)}
                        >
                          {t("admin.sessions.revokeShare")}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="glass rounded-full px-3 py-1.5 text-xs disabled:opacity-40"
                        disabled={busyId === row.id}
                        onClick={() => void onArchive(row)}
                      >
                        {row.status === "archived" ? t("admin.sessions.restore") : t("admin.sessions.archive")}
                      </button>
                    </div>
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

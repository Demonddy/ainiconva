import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../../components/Toast";
import { useAuth } from "../../hooks/useAuth";
import {
  fetchAdminOperators,
  formatAdminDate,
  grantOperator,
  revokeOperator,
  type AdminOperatorRow,
} from "../../lib/admin";
import { AdminPageHeader, AdminTable } from "./adminUi";

export function AdminOperatorsPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { showError, showSuccess } = useToast();
  const [rows, setRows] = useState<AdminOperatorRow[]>([]);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setRows(await fetchAdminOperators());
  }

  useEffect(() => {
    load().catch((err: unknown) => showError(err, "admin.errors.load"));
  }, [showError]);

  async function onGrant(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await grantOperator(email);
      setEmail("");
      await load();
      showSuccess(t("admin.operators.granted"));
    } catch (err) {
      showError(err, "admin.errors.action");
    } finally {
      setBusy(false);
    }
  }

  async function onRevoke(row: AdminOperatorRow) {
    setBusy(true);
    try {
      await revokeOperator(row.user_id);
      await load();
      showSuccess(t("admin.operators.revoked"));
    } catch (err) {
      showError(err, "admin.errors.action");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 pb-4">
      <AdminPageHeader title={t("admin.operators.title")} subtitle={t("admin.operators.subtitle")} />
      <form className="glass flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-end" onSubmit={onGrant}>
        <label className="block min-w-0 flex-1 text-sm">
          {t("admin.operators.email")}
          <input
            className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="operator@example.com"
          />
        </label>
        <button className="glass-strong rounded-full px-5 py-2.5 text-sm disabled:opacity-60" disabled={busy} type="submit">
          {t("admin.operators.grant")}
        </button>
      </form>
      <AdminTable>
        <table className="admin-table">
          <thead>
            <tr>
              <th>{t("admin.operators.operator")}</th>
              <th>{t("admin.operators.since")}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.user_id}>
                <td>
                  <p className="font-medium">{row.display_name || row.email}</p>
                  <p className="text-xs text-white/50">{row.email}</p>
                </td>
                <td className="text-xs text-white/65">{formatAdminDate(row.created_at, i18n.language)}</td>
                <td className="text-end">
                  <button
                    type="button"
                    className="glass rounded-full px-3 py-1.5 text-xs disabled:opacity-40"
                    disabled={busy || row.user_id === user?.id || rows.length <= 1}
                    onClick={() => void onRevoke(row)}
                  >
                    {t("admin.operators.revoke")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </AdminTable>
    </div>
  );
}

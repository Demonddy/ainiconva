import { BrowserRouter, Navigate, Route, Routes, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthProvider } from "./hooks/useAuth";
import { ToastProvider } from "./components/Toast";
import { AdminShell } from "./components/AdminShell";
import { ChatShell } from "./components/ChatShell";
import { RequireAdmin } from "./components/RequireAdmin";
import { RequireAuth } from "./components/RequireAuth";
import { HomePage } from "./pages/HomePage";
import { LibraryPage } from "./pages/LibraryPage";
import { ChatPage } from "./pages/ChatPage";
import { SharePage } from "./pages/SharePage";
import { MergePage } from "./pages/MergePage";
import { SettingsPage } from "./pages/SettingsPage";
import { ConnectLandingPage } from "./pages/ConnectLandingPage";
import { McpConnectPage } from "./pages/McpConnectPage";
import { WriteApprovePage } from "./pages/WriteApprovePage";
import { WriteSavePage } from "./pages/WriteSavePage";
import { CliConnectPage } from "./pages/CliConnectPage";
import { ProfilePage } from "./pages/ProfilePage";
import { DonatePage } from "./pages/DonatePage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { TermsPage } from "./pages/TermsPage";
import { CookiesPage } from "./pages/CookiesPage";
import { SupportPage } from "./pages/SupportPage";
import { CookieNotice } from "./components/CookieNotice";
import { InstallAppPrompt } from "./components/InstallAppPrompt";
import { UpdatePrompt } from "./components/UpdatePrompt";
import { SubdomainLegalGate } from "./components/SubdomainLegalGate";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { AuthConfirmPage } from "./pages/AuthConfirmPage";
import { MagicLinkPage } from "./pages/MagicLinkPage";
import { ReauthenticatePage } from "./pages/ReauthenticatePage";
import { AdminOverviewPage } from "./pages/admin/AdminOverviewPage";
import { AdminUsersPage } from "./pages/admin/AdminUsersPage";
import { AdminSessionsPage } from "./pages/admin/AdminSessionsPage";
import { AdminTokensPage } from "./pages/admin/AdminTokensPage";
import { AdminHealthPage } from "./pages/admin/AdminHealthPage";
import { AdminAuditPage } from "./pages/admin/AdminAuditPage";
import { AdminOperatorsPage } from "./pages/admin/AdminOperatorsPage";
import { supabaseConfigured } from "./lib/supabase";
import { DocumentMeta } from "./i18n/DocumentMeta";
import { BrandLockup } from "./components/BrandMark";

function RedirectSessionToChat() {
  const { id } = useParams();
  return <Navigate to={`/chat/${id}`} replace />;
}

function MissingBuildEnv() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex h-full max-w-lg flex-col justify-center px-4">
      <div className="glass rounded-[32px] p-6">
        <div className="mb-4">
          <BrandLockup />
        </div>
        <h1 className="text-2xl font-semibold">{t("env.title")}</h1>
        <p className="mt-3 text-sm text-white/70">{t("env.p1")}</p>
        <p className="mt-3 text-sm text-white/70">{t("env.p2")}</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <>
      <DocumentMeta />
      {!supabaseConfigured ? (
        <MissingBuildEnv />
      ) : (
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
            <SubdomainLegalGate>
            <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col items-center gap-2 px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-4">
              <UpdatePrompt />
              <InstallAppPrompt />
              <CookieNotice />
            </div>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/donate" element={<DonatePage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/cookies" element={<CookiesPage />} />
              <Route path="/support" element={<SupportPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/auth/confirm" element={<AuthConfirmPage flow="signup" />} />
              <Route path="/auth/invite" element={<AuthConfirmPage flow="invite" />} />
              <Route path="/auth/change-email" element={<AuthConfirmPage flow="email_change" />} />
              <Route path="/auth/magic" element={<MagicLinkPage />} />
              <Route path="/auth/reauthenticate" element={<ReauthenticatePage />} />
              <Route path="/share/:id" element={<SharePage />} />
              <Route path="/connect" element={<ConnectLandingPage />} />
              <Route path="/connect/mcp" element={<McpConnectPage />} />
              <Route path="/approve/:id" element={<WriteApprovePage />} />
              <Route path="/save/:id" element={<WriteSavePage />} />
              <Route path="/connect/cli" element={<CliConnectPage />} />
              <Route element={<RequireAuth />}>
                <Route element={<ChatShell />}>
                  <Route path="/library" element={<LibraryPage />} />
                  <Route path="/session/:id" element={<RedirectSessionToChat />} />
                  <Route path="/chat/:id" element={<ChatPage />} />
                  <Route path="/merge" element={<MergePage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                </Route>
                <Route element={<RequireAdmin />}>
                  <Route element={<AdminShell />}>
                    <Route path="/admin" element={<AdminOverviewPage />} />
                    <Route path="/admin/users" element={<AdminUsersPage />} />
                    <Route path="/admin/sessions" element={<AdminSessionsPage />} />
                    <Route path="/admin/tokens" element={<AdminTokensPage />} />
                    <Route path="/admin/health" element={<AdminHealthPage />} />
                    <Route path="/admin/audit" element={<AdminAuditPage />} />
                    <Route path="/admin/operators" element={<AdminOperatorsPage />} />
                  </Route>
                </Route>
              </Route>
            </Routes>
            </SubdomainLegalGate>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      )}
    </>
  );
}

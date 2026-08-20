import { BrowserRouter, Navigate, Route, Routes, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthProvider } from "./hooks/useAuth";
import { ChatShell } from "./components/ChatShell";
import { RequireAuth } from "./components/RequireAuth";
import { HomePage } from "./pages/HomePage";
import { LibraryPage } from "./pages/LibraryPage";
import { ChatPage } from "./pages/ChatPage";
import { SharePage } from "./pages/SharePage";
import { MergePage } from "./pages/MergePage";
import { SettingsPage } from "./pages/SettingsPage";
import { McpConnectPage } from "./pages/McpConnectPage";
import { McpCliConnectPage } from "./pages/McpCliConnectPage";
import { ProfilePage } from "./pages/ProfilePage";
import { DonatePage } from "./pages/DonatePage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { supabaseConfigured } from "./lib/supabase";
import { DocumentMeta } from "./i18n/DocumentMeta";
import { BRAND } from "./i18n/brand";

function RedirectSessionToChat() {
  const { id } = useParams();
  return <Navigate to={`/chat/${id}`} replace />;
}

function MissingBuildEnv() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex h-full max-w-lg flex-col justify-center px-4">
      <div className="glass rounded-[32px] p-6">
        <p className="mb-2 text-sm uppercase tracking-[0.18em] text-white/60">{BRAND}</p>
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
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/donate" element={<DonatePage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/share/:id" element={<SharePage />} />
              <Route path="/connect/mcp" element={<McpConnectPage />} />
              <Route path="/connect/cli" element={<McpCliConnectPage />} />
              <Route element={<RequireAuth />}>
                <Route element={<ChatShell />}>
                  <Route path="/library" element={<LibraryPage />} />
                  <Route path="/session/:id" element={<RedirectSessionToChat />} />
                  <Route path="/chat/:id" element={<ChatPage />} />
                  <Route path="/merge" element={<MergePage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                </Route>
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      )}
    </>
  );
}

import { BrowserRouter, Navigate, Route, Routes, useParams } from "react-router-dom";
import { AuthProvider } from "./hooks/useAuth";
import { ChatShell } from "./components/ChatShell";
import { RequireAuth } from "./components/RequireAuth";
import { HomePage } from "./pages/HomePage";
import { LibraryPage } from "./pages/LibraryPage";
import { ChatPage } from "./pages/ChatPage";
import { SharePage } from "./pages/SharePage";
import { MergePage } from "./pages/MergePage";
import { SettingsPage } from "./pages/SettingsPage";
import { ProfilePage } from "./pages/ProfilePage";
import { DonatePage } from "./pages/DonatePage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { supabaseConfigured } from "./lib/supabase";

function RedirectSessionToChat() {
  const { id } = useParams();
  return <Navigate to={`/chat/${id}`} replace />;
}

function MissingBuildEnv() {
  return (
    <div className="mx-auto flex h-full max-w-lg flex-col justify-center px-4">
      <div className="glass rounded-[32px] p-6">
        <p className="mb-2 text-sm uppercase tracking-[0.18em] text-white/60">Ainiconva</p>
        <h1 className="text-2xl font-semibold">App env was not baked into this build</h1>
        <p className="mt-3 text-sm text-white/70">
          Vite inlines <code className="text-white/90">VITE_SUPABASE_URL</code> and{" "}
          <code className="text-white/90">VITE_SUPABASE_PUBLISHABLE_KEY</code> at{" "}
          <code className="text-white/90">npm run build</code>. Cloudflare Worker runtime
          variables are not visible to this static bundle.
        </p>
        <p className="mt-3 text-sm text-white/70">
          Set these as <strong>Worker variables</strong> on the{" "}
          <code className="text-white/90">ainiconva</code> Worker in Cloudflare (exact names above),
          or as GitHub Actions repository variables/secrets so they are baked in at build time.
          Then redeploy.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  if (!supabaseConfigured) return <MissingBuildEnv />;

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/donate" element={<DonatePage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/share/:id" element={<SharePage />} />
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
  );
}

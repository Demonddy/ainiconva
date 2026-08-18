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

function RedirectSessionToChat() {
  const { id } = useParams();
  return <Navigate to={`/chat/${id}`} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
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

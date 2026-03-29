import "./index.css";
import Auth from "./pages/public/Auth";
import Setup from "./pages/public/Setup";
import JoinWorkspace from "./pages/public/JoinWorkspace";
import VerifyEmail from "./pages/public/VerifyEmail";
import ForgotPassword from "./pages/public/ForgotPassword";
import ResetPassword from "./pages/public/ResetPassword";
import Dashboard from "./pages/dashboard/Dashboard";
import WorkspaceDetail from "./pages/dashboard/WorkspaceDetail";
import Chat from "./pages/dashboard/Chat";
import { AuthProvider } from "./context/AuthContext";
import { useAuth } from "./context/auth";
import { ThemeProvider } from "./context/ThemeContext";
import { useTheme } from "./context/theme";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router";
import { useEffect } from "react";

// Protected route wrapper
const ProtectedRoute = () => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-foreground">
        <div className="flex flex-col items-center gap-3 animate-fade-in">
          <div className="h-10 w-10 rounded-xl bg-indigo-500/20 flex items-center justify-center">
            <div className="h-4 w-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
          </div>
        </div>
      </div>
    );
  }
  return user ? <Outlet /> : <Navigate to="/" replace />;
};

function AppContent() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Auth />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/join/:token" element={<JoinWorkspace />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/setup" element={<Setup />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/workspace/:workspaceId" element={<WorkspaceDetail />} />
          <Route path="/workspace/:workspaceId/chat" element={<Chat />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

function ThemeSync() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (!user?.preferences) return;
    const preferred = user.preferences.darkMode ? "dark" : "light";
    if (theme !== preferred) {
      setTheme(preferred);
    }
  }, [setTheme, theme, user?.preferences]);

  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ThemeSync />
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}

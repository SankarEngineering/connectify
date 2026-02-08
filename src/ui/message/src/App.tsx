import "./index.css";
import Auth from "./pages/public/Auth";
import Setup from "./pages/public/Setup";
import JoinWorkspace from "./pages/public/JoinWorkspace";
import Dashboard from "./pages/dashboard/Dashboard";
import WorkspaceDetail from "./pages/dashboard/WorkspaceDetail";
import Chat from "./pages/dashboard/Chat";
import { AuthProvider } from "./context/AuthContext";
import { useAuth } from "./context/auth";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router";

// Protected route wrapper
const ProtectedRoute = () => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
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

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

import "./index.css";
import Auth from "./pages/auth/Auth";
import { tokenStorage } from "./api/apiConfig";
import { Route, Routes, BrowserRouter, Navigate } from "react-router";
import type { ReactNode } from "react";
import Chat from "./pages/main/Chat";
import Workspace from "./pages/workspace/Workspace";
import { ThemeProvider } from "./context/ThemeContext";

function ProtectedRoute({ children }: { children: ReactNode }) {
  const token = tokenStorage.getAccessToken();
  if (!token) {
    return <Navigate to="/auth" replace />;
  }
  return <>{children}</>;
}

function PublicRoute({ children }: { children: ReactNode }) {
  const token = tokenStorage.getAccessToken();
  const isExpired = tokenStorage.isTokenExpired();
  
  if (token && !isExpired) {
    return <Navigate to="/workspace" replace />;
  }
  return <>{children}</>;
}

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/auth"
            element={
              <PublicRoute>
                <Auth />
              </PublicRoute>
            }
          />
          
          <Route
            path="/workspace"
            element={
              <ProtectedRoute>
                <Workspace />
              </ProtectedRoute>
            }
          />

          <Route
            path="/chat"
            element={
              <ProtectedRoute>
                <Chat />
              </ProtectedRoute>
            }
          />

          <Route
            path="*"
            element={
              tokenStorage.getAccessToken() && !tokenStorage.isTokenExpired()
                ? <Navigate to="/workspace" replace />
                : <Navigate to="/auth" replace />
            }
          />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;

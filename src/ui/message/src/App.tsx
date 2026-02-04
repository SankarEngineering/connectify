import "./index.css";
import Auth from "./pages/public/Auth";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router";

// 1. Create a wrapper for protected logic
const ProtectedRoute = () => {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  return user ? <Outlet /> : <Navigate to="/" replace />;
};

function AppContent() {
  // Now this works because it's a child of AuthProvider
  const { user } = useAuth();
  
  console.log("Current User:", user);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Auth />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<div>Dashboard Page</div>} />
          <Route path="/profile" element={<div>Profile Page</div>} />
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
import { BrowserRouter, Navigate, Route, Routes } from "react-router"

import AuthGuard, { GuestGuard } from "@/components/AuthGuard.tsx"
import { AuthPage } from "@/pages/AuthPage.tsx"
import { Home } from "@/pages/Home.tsx"

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public: signed-in users are redirected away */}
        <Route element={<GuestGuard />}>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
        </Route>

        {/* Protected */}
        <Route element={<AuthGuard />}>
          <Route path="/" element={<Home />} />
        </Route>

        {/* Unknown route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

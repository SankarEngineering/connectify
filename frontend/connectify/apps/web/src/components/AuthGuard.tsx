import { Loader2 } from "lucide-react"
import { Navigate, Outlet, useLocation } from "react-router"

import { useAuth } from "@/context/AuthProvider.tsx"

function FullScreenSpinner() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="flex h-full min-h-screen items-center justify-center bg-shell text-shell-muted"
    >
      <Loader2 className="size-6 animate-spin" aria-hidden />
    </div>
  )
}

/** Wraps routes that require a signed-in user. Remembers where the user was heading. */
export default function AuthGuard() {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()

  if (loading) return <FullScreenSpinner />

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}

/** Wraps /login and /signup: an already signed-in user is sent to the app instead. */
export function GuestGuard() {
  const { isAuthenticated, loading } = useAuth()

  if (loading) return <FullScreenSpinner />

  if (isAuthenticated) return <Navigate to="/" replace />

  return <Outlet />
}

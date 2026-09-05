import { LogOut, MessageSquare } from "lucide-react"
import { useState } from "react"

import { useAuth } from "@/context/AuthProvider.tsx"

/**
 * Placeholder landing page behind AuthGuard. Confirms the session is wired end
 * to end; the real workspace UI will replace this.
 */
export function Home() {
  const { user, logout } = useAuth()
  const [signingOut, setSigningOut] = useState(false)

  async function handleLogout() {
    setSigningOut(true)
    try {
      await logout()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#070D17] text-white">
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-3">
        <div className="flex items-center gap-2 font-semibold">
          <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-600">
            <MessageSquare className="size-4" aria-hidden />
          </span>
          Connectify
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={signingOut}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-60"
        >
          <LogOut className="size-4" aria-hidden />
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </header>

      <main className="flex flex-1 items-center justify-center px-6">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-bold">
            Hi {user?.displayName ?? "there"} 👋
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            You are signed in as {user?.email}. Your workspace is coming soon.
          </p>
        </div>
      </main>
    </div>
  )
}

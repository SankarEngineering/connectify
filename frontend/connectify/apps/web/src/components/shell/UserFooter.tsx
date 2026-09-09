import { LogOut } from "lucide-react"
import { useState } from "react"

import { Avatar } from "@/components/ui/Avatar.tsx"
import { useAuth } from "@/context/AuthProvider.tsx"

export function UserFooter() {
  const { user, logout } = useAuth()
  const [signingOut, setSigningOut] = useState(false)

  if (!user) return null

  async function handleLogout() {
    setSigningOut(true)
    try {
      await logout()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="flex items-center gap-2 border-t border-shell-border px-3 py-2">
      <Avatar name={user.displayName} seed={user.id} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-shell-fg">{user.displayName}</p>
        <p className="truncate text-[11px] text-shell-subtle">{user.email}</p>
      </div>
      <button
        type="button"
        onClick={() => void handleLogout()}
        disabled={signingOut}
        aria-label={signingOut ? "Signing out" : "Sign out"}
        title="Sign out"
        className="rounded-md p-1.5 text-shell-muted hover:bg-shell-hover hover:text-shell-fg focus-visible:outline-2 focus-visible:outline-shell-accent disabled:opacity-60"
      >
        <LogOut className="size-4" aria-hidden />
      </button>
    </div>
  )
}

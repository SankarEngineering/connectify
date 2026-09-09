import { useEffect, useState } from "react"
import { Outlet } from "react-router"

import { JumpToChannel } from "@/components/shell/JumpToChannel.tsx"
import { MemberPanel } from "@/components/shell/MemberPanel.tsx"
import { Sidebar } from "@/components/shell/Sidebar.tsx"
import { cn } from "@workspace/ui/lib/utils"

function initialMembersOpen(): boolean {
  if (typeof window === "undefined") return true
  return window.matchMedia("(min-width: 1280px)").matches
}

export function AppShell() {
  const [membersOpen, setMembersOpen] = useState(initialMembersOpen)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [jumpOpen, setJumpOpen] = useState(false)
  const [jumpNonce, setJumpNonce] = useState(0)

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setJumpNonce((n) => n + 1)
        setJumpOpen(true)
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [])

  const outletContext: ShellOutletContext = {
    membersOpen,
    setMembersOpen,
    sidebarOpen,
    setSidebarOpen,
  }

  return (
    <div className="flex h-full bg-background text-foreground">
      <a
        href="#main-transcript"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:shadow"
      >
        Skip to messages
      </a>

      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-20 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <Sidebar
        onNavigate={() => setSidebarOpen(false)}
        className={cn(
          "fixed inset-y-0 left-0 z-30 transition-transform md:static md:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      />

      <Outlet context={outletContext} />

      {membersOpen ? (
        <div className="hidden h-full xl:flex">
          <MemberPanel />
        </div>
      ) : null}

      {membersOpen ? (
        <div className="fixed inset-0 z-30 flex justify-end xl:hidden">
          <button
            type="button"
            aria-label="Close members"
            className="absolute inset-0 bg-black/40"
            onClick={() => setMembersOpen(false)}
          />
          <div className="relative h-full shadow-xl">
            <MemberPanel />
          </div>
        </div>
      ) : null}

      <JumpToChannel key={jumpNonce} open={jumpOpen} onClose={() => setJumpOpen(false)} />
    </div>
  )
}

export interface ShellOutletContext {
  membersOpen: boolean
  setMembersOpen: (open: boolean | ((value: boolean) => boolean)) => void
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean | ((value: boolean) => boolean)) => void
}

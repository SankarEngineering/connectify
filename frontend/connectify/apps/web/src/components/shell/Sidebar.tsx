import { Hash, Plus } from "lucide-react"
import { useState } from "react"

import { CreateChannelDialog } from "@/components/chat/CreateChannelDialog.tsx"
import { CreateGroupDialog } from "@/components/chat/CreateGroupDialog.tsx"
import { StartDmDialog } from "@/components/chat/StartDmDialog.tsx"
import { BrandLockup } from "@/components/brand/BrandMark.tsx"
import { ChannelNav } from "@/components/shell/ChannelNav.tsx"
import { UserFooter } from "@/components/shell/UserFooter.tsx"
import { WorkspaceSwitcher } from "@/components/shell/WorkspaceSwitcher.tsx"
import { ErrorState, LoadingState } from "@/components/ui/StatusViews.tsx"
import { useWorkspace } from "@/context/WorkspaceProvider.tsx"
import { cn } from "@workspace/ui/lib/utils"

interface SidebarProps {
  className?: string
  onNavigate?: () => void
}

export function Sidebar({ className, onNavigate }: SidebarProps) {
  const { workspace, channels, status, error, refresh } = useWorkspace()
  const [query, setQuery] = useState("")
  const [createOpen, setCreateOpen] = useState(false)
  const [dmOpen, setDmOpen] = useState(false)
  const [groupOpen, setGroupOpen] = useState(false)

  return (
    <aside
      className={cn(
        "flex h-full w-[260px] shrink-0 flex-col bg-shell-sidebar text-shell-fg",
        className
      )}
    >
      <div className="border-b border-shell-border px-3 py-2">
        <BrandLockup size="sm" className="mb-1.5 text-shell-fg" />
        <WorkspaceSwitcher />
      </div>

      {status === "loading" && !workspace ? (
        <LoadingState label="Loading workspace" className="text-shell-muted" />
      ) : status === "error" && !workspace ? (
        <ErrorState
          title="Couldn’t load workspace"
          description={error ?? undefined}
          action={
            <button
              type="button"
              onClick={() => void refresh()}
              className="h-8 rounded-md bg-shell-hover px-3 text-xs text-shell-fg"
            >
              Retry
            </button>
          }
          className="text-shell-fg"
        />
      ) : workspace ? (
        <ChannelNav
          workspaceId={workspace.id}
          channels={channels}
          query={query}
          onQueryChange={setQuery}
          onCreateChannel={() => setCreateOpen(true)}
          onStartDm={() => setDmOpen(true)}
          onCreateGroup={() => setGroupOpen(true)}
          onNavigate={onNavigate}
        />
      ) : null}

      {workspace && channels.length === 0 && status === "ready" ? (
        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-shell-border px-2 py-2 text-xs text-shell-muted hover:border-shell-accent hover:text-shell-fg"
          >
            <Plus className="size-3.5" aria-hidden />
            <Hash className="size-3.5" aria-hidden />
            Create your first channel
          </button>
        </div>
      ) : null}

      <UserFooter />
      <CreateChannelDialog open={createOpen} onClose={() => setCreateOpen(false)} />
      <CreateGroupDialog open={groupOpen} onClose={() => setGroupOpen(false)} />
      <StartDmDialog open={dmOpen} onClose={() => setDmOpen(false)} />
    </aside>
  )
}

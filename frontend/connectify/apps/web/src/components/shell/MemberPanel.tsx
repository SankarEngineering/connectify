import { Users } from "lucide-react"
import { useState } from "react"
import { useNavigate } from "react-router"

import { Avatar } from "@/components/ui/Avatar.tsx"
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StatusViews.tsx"
import { useAuth } from "@/context/AuthProvider.tsx"
import { useWorkspace } from "@/context/WorkspaceProvider.tsx"
import { errorMessage } from "@/lib/api.ts"

export function MemberPanel() {
  const { user } = useAuth()
  const { members, workspace, status, error, refresh, openDm } = useWorkspace()
  const navigate = useNavigate()
  const [pendingId, setPendingId] = useState<number | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  async function handleMessage(userId: number) {
    if (!workspace || userId === user?.id) return
    setPendingId(userId)
    setActionError(null)
    try {
      const channel = await openDm(userId)
      navigate(`/w/${workspace.id}/c/${channel.id}`)
    } catch (err) {
      setActionError(errorMessage(err, "Could not open a direct message."))
    } finally {
      setPendingId(null)
    }
  }

  return (
    <aside
      aria-label="Members"
      className="flex h-full w-[240px] shrink-0 flex-col border-l border-border bg-background"
    >
      <header className="flex h-12 items-center border-b border-border px-3">
        <h2 className="text-sm font-semibold">
          Members
          <span className="ml-1.5 font-normal text-muted-foreground">{members.length}</span>
        </h2>
      </header>

      {status === "loading" && members.length === 0 ? (
        <LoadingState label="Loading members" />
      ) : status === "error" && members.length === 0 ? (
        <ErrorState
          title="Couldn’t load members"
          description={error ?? undefined}
          action={
            <button type="button" onClick={() => void refresh()} className="text-sm text-primary">
              Retry
            </button>
          }
        />
      ) : members.length === 0 ? (
        <EmptyState title="No members yet" description="This workspace has no members to show." icon={Users} />
      ) : (
        <ul className="flex-1 overflow-y-auto px-1 py-2">
          {members.map((member) => {
            const isSelf = member.userId === user?.id
            return (
              <li key={member.id}>
                <button
                  type="button"
                  disabled={isSelf || pendingId !== null}
                  onClick={() => void handleMessage(member.userId)}
                  title={isSelf ? "This is you" : `Message ${member.userDisplayName}`}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted disabled:cursor-default disabled:hover:bg-transparent"
                >
                  <Avatar name={member.userDisplayName} seed={member.userId} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">
                      {member.userDisplayName}
                      {isSelf ? (
                        <span className="ml-1 text-xs text-muted-foreground">you</span>
                      ) : null}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground capitalize">
                      {member.role.toLowerCase()}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {actionError ? (
        <p role="alert" className="px-3 pb-2 text-xs text-destructive">
          {actionError}
        </p>
      ) : null}
    </aside>
  )
}

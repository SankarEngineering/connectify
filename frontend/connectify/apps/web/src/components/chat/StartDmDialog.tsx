import { useMemo, useState } from "react"
import { useNavigate } from "react-router"

import { Avatar } from "@/components/ui/Avatar.tsx"
import { Modal } from "@/components/ui/Modal.tsx"
import { useAuth } from "@/context/AuthProvider.tsx"
import { useWorkspace } from "@/context/WorkspaceProvider.tsx"
import { errorMessage } from "@/lib/api.ts"
import { EmptyState } from "@/components/ui/StatusViews.tsx"

interface StartDmDialogProps {
  open: boolean
  onClose: () => void
}

export function StartDmDialog({ open, onClose }: StartDmDialogProps) {
  const { user } = useAuth()
  const { members, workspace, openDm } = useWorkspace()
  const navigate = useNavigate()
  const [query, setQuery] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pendingId, setPendingId] = useState<number | null>(null)

  const others = useMemo(() => {
    const q = query.trim().toLowerCase()
    return members
      .filter((member) => member.userId !== user?.id)
      .filter((member) => {
        if (!q) return true
        return (
          member.userDisplayName.toLowerCase().includes(q) ||
          member.userEmail.toLowerCase().includes(q)
        )
      })
  }, [members, query, user?.id])

  async function handleSelect(userId: number) {
    if (!workspace) return
    setPendingId(userId)
    setError(null)
    try {
      const channel = await openDm(userId)
      onClose()
      setQuery("")
      navigate(`/w/${workspace.id}/c/${channel.id}`)
    } catch (err) {
      setError(errorMessage(err, "Could not open a direct message."))
    } finally {
      setPendingId(null)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Direct message"
      description="Start a conversation with someone in this workspace."
    >
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search members"
        aria-label="Search members"
        className="h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
      />
      {error ? (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {error}
        </p>
      ) : null}
      <ul className="mt-3 max-h-64 overflow-y-auto" role="listbox" aria-label="Members">
        {others.length === 0 ? (
          <EmptyState
            title="No one to message"
            description="Invite teammates to this workspace first."
            className="py-8"
          />
        ) : (
          others.map((member) => (
            <li key={member.userId}>
              <button
                type="button"
                role="option"
                disabled={pendingId !== null}
                onClick={() => void handleSelect(member.userId)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted disabled:opacity-60"
              >
                <Avatar name={member.userDisplayName} seed={member.userId} size="sm" />
                <span className="min-w-0 flex-1 truncate">{member.userDisplayName}</span>
                {pendingId === member.userId ? (
                  <span className="text-xs text-muted-foreground">Opening…</span>
                ) : null}
              </button>
            </li>
          ))
        )}
      </ul>
    </Modal>
  )
}

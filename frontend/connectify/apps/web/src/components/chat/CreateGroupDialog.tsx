import { useMemo, useState, type FormEvent } from "react"
import { useNavigate } from "react-router"

import { Avatar } from "@/components/ui/Avatar.tsx"
import { Modal } from "@/components/ui/Modal.tsx"
import { EmptyState } from "@/components/ui/StatusViews.tsx"
import { useAuth } from "@/context/AuthProvider.tsx"
import { useWorkspace } from "@/context/WorkspaceProvider.tsx"
import { ApiError, ErrorCodes, errorMessage } from "@/lib/api.ts"

interface CreateGroupDialogProps {
  open: boolean
  onClose: () => void
}

export function CreateGroupDialog({ open, onClose }: CreateGroupDialogProps) {
  const { user } = useAuth()
  const { members, workspace, createGroup } = useWorkspace()
  const navigate = useNavigate()
  const [name, setName] = useState("")
  const [selected, setSelected] = useState<number[]>([])
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const others = useMemo(
    () => members.filter((member) => member.userId !== user?.id),
    [members, user?.id]
  )

  function toggleMember(userId: number) {
    setSelected((current) =>
      current.includes(userId) ? current.filter((id) => id !== userId) : [...current, userId]
    )
  }

  function reset() {
    setName("")
    setSelected([])
    setError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!workspace) return
    const trimmed = name.trim()
    if (!trimmed) {
      setError("Give the group a name.")
      return
    }
    if (trimmed.length > 80) {
      setError("Keep the name under 80 characters.")
      return
    }
    if (selected.length === 0) {
      setError("Pick at least one teammate.")
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const channel = await createGroup(trimmed, selected)
      reset()
      onClose()
      navigate(`/w/${workspace.id}/c/${channel.id}`)
    } catch (err) {
      if (err instanceof ApiError && err.code === ErrorCodes.CHANNEL_ALREADY_EXISTS) {
        setError("A conversation with this name already exists.")
      } else {
        setError(errorMessage(err, "Could not create the group."))
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        reset()
        onClose()
      }}
      title="New group"
      description="A private group conversation. This is not a named #channel."
    >
      {others.length === 0 ? (
        <EmptyState
          title="No one to add"
          description="Invite teammates to this workspace first."
          className="py-8"
        />
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label htmlFor="group-name" className="text-sm font-medium">
              Name
            </label>
            <input
              id="group-name"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. project leads"
              autoComplete="off"
              maxLength={80}
              className="mt-1.5 h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
            />
          </div>
          <fieldset>
            <legend className="text-sm font-medium">Members</legend>
            <ul className="mt-1.5 max-h-48 overflow-y-auto" aria-label="Workspace members">
              {others.map((member) => {
                const checked = selected.includes(member.userId)
                return (
                  <li key={member.userId}>
                    <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMember(member.userId)}
                        className="size-4 accent-indigo-600"
                      />
                      <Avatar name={member.userDisplayName} seed={member.userId} size="sm" />
                      <span className="min-w-0 flex-1 truncate">{member.userDisplayName}</span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </fieldset>
          {error ? (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                reset()
                onClose()
              }}
              className="h-8 rounded-md px-3 text-sm text-muted-foreground hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-8 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {submitting ? "Creating…" : "Create group"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}

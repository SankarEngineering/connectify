import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router"

import { Modal } from "@/components/ui/Modal.tsx"
import { useWorkspace } from "@/context/WorkspaceProvider.tsx"
import { ApiError, ErrorCodes, errorMessage } from "@/lib/api.ts"

interface CreateChannelDialogProps {
  open: boolean
  onClose: () => void
}

export function CreateChannelDialog({ open, onClose }: CreateChannelDialogProps) {
  const { createChannel } = useWorkspace()
  const navigate = useNavigate()
  const [name, setName] = useState("")
  const [isPrivate, setIsPrivate] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const named = form.querySelector<HTMLInputElement>("#channel-name")
    const privateBox = form.querySelector<HTMLInputElement>('input[name="isPrivate"]')
    const rawName = named?.value || name
    const privateFromForm = Boolean(privateBox?.checked)
    const trimmed = rawName.trim().replace(/^#/, "")
    if (!trimmed) {
      setError("Give the channel a name.")
      return
    }
    if (trimmed.length > 80) {
      setError("Keep the name under 80 characters.")
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const channel = await createChannel(trimmed, { isPrivate: isPrivate || privateFromForm })
      setName("")
      setIsPrivate(false)
      onClose()
      navigate(`/w/${channel.workspaceId}/c/${channel.id}`)
    } catch (err) {
      if (err instanceof ApiError && err.code === ErrorCodes.CHANNEL_ALREADY_EXISTS) {
        setError("A channel with this name already exists.")
      } else {
        setError(errorMessage(err, "Could not create the channel."))
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create a channel"
      description="Public channels are visible to everyone in the workspace. Private channels are invite-only."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div>
          <label htmlFor="channel-name" className="text-sm font-medium">
            Name
          </label>
          <input
            id="channel-name"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. product-updates"
            autoComplete="off"
            maxLength={80}
            className="mt-1.5 h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="isPrivate"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
            className="size-4 accent-indigo-600"
          />
          Make private
        </label>
        {error ? (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded-md px-3 text-sm text-muted-foreground hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="h-8 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          >
            {submitting ? "Creating…" : "Create"}
          </button>
        </div>
      </form>
    </Modal>
  )
}

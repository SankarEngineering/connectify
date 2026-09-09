import { Check, ChevronsUpDown, Plus } from "lucide-react"
import { useEffect, useId, useRef, useState, type FormEvent } from "react"
import { useNavigate } from "react-router"

import { Modal } from "@/components/ui/Modal.tsx"
import { useWorkspace } from "@/context/WorkspaceProvider.tsx"
import { errorMessage } from "@/lib/api.ts"
import { workspaceInitials } from "@/lib/format.ts"
import { cn } from "@workspace/ui/lib/utils"

export function WorkspaceSwitcher() {
  const { workspace, workspaces, switchWorkspace, createWorkspace } = useWorkspace()
  const [open, setOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", handleClick)
    document.addEventListener("keydown", handleKey)
    return () => {
      document.removeEventListener("mousedown", handleClick)
      document.removeEventListener("keydown", handleKey)
    }
  }, [])

  if (!workspace) return null

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-shell-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shell-accent"
      >
        <span
          aria-hidden
          className="flex size-8 shrink-0 items-center justify-center rounded-md bg-shell-accent text-xs font-bold text-white"
        >
          {workspaceInitials(workspace.name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-shell-fg">
            {workspace.name}
          </span>
          <span className="block truncate text-[11px] text-shell-muted">Workspace</span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-shell-muted" aria-hidden />
      </button>

      {open ? (
        <div
          id={menuId}
          role="listbox"
          aria-label="Workspaces"
          className="absolute top-full right-2 left-2 z-30 mt-1 overflow-hidden rounded-md border border-shell-border bg-shell-elevated py-1 shadow-xl"
        >
          {workspaces.map((item) => {
            const selected = item.id === workspace.id
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  setOpen(false)
                  if (!selected) switchWorkspace(item.id)
                }}
                className={cn(
                  "flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm hover:bg-shell-hover",
                  selected && "bg-shell-active"
                )}
              >
                <span className="flex size-6 items-center justify-center rounded bg-shell-accent/80 text-[10px] font-bold">
                  {workspaceInitials(item.name)}
                </span>
                <span className="min-w-0 flex-1 truncate">{item.name}</span>
                {selected ? <Check className="size-3.5 text-shell-muted" aria-hidden /> : null}
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              setCreating(true)
            }}
            className="mt-1 flex w-full items-center gap-2 border-t border-shell-border px-2 py-1.5 text-left text-sm text-shell-muted hover:bg-shell-hover hover:text-shell-fg"
          >
            <Plus className="size-3.5" aria-hidden />
            Create workspace
          </button>
        </div>
      ) : null}

      <CreateWorkspaceDialog open={creating} onClose={() => setCreating(false)} onCreated={createWorkspace} />
    </div>
  )
}

function CreateWorkspaceDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated: (name: string) => Promise<{ id: number }>
}) {
  const navigate = useNavigate()
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError("Workspace name is required.")
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const created = await onCreated(trimmed)
      setName("")
      onClose()
      navigate(`/w/${created.id}`)
    } catch (err) {
      setError(errorMessage(err, "Could not create the workspace."))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create a workspace"
      description="A workspace is your team’s home for channels and messages."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div>
          <label htmlFor="workspace-name" className="text-sm font-medium">
            Workspace name
          </label>
          <input
            id="workspace-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Acme Engineering"
            maxLength={100}
            className="mt-1.5 h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
          />
        </div>
        {error ? (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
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
            className="h-8 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {submitting ? "Creating…" : "Create"}
          </button>
        </div>
      </form>
    </Modal>
  )
}

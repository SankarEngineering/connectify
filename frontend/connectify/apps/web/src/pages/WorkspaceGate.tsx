import { useEffect, useState, type FormEvent } from "react"
import { Navigate, useNavigate } from "react-router"

import { BrandLockup } from "@/components/brand/BrandMark.tsx"
import {
  PrimaryButton,
  TextField,
} from "@/components/ui/FormControls.tsx"
import { ErrorState, LoadingState } from "@/components/ui/StatusViews.tsx"
import { useAuth } from "@/context/AuthProvider.tsx"
import { errorMessage } from "@/lib/api.ts"
import { sessionPrefs } from "@/lib/storage.ts"
import { workspaceApi, type Workspace } from "@/lib/workspace-api.ts"

/**
 * Entry after login: send the user to their last (or first) workspace, or
 * prompt them to create one if they have none.
 */
export function WorkspaceGate() {
  const { user } = useAuth()
  const [workspaces, setWorkspaces] = useState<Workspace[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    workspaceApi
      .list(controller.signal)
      .then((response) => {
        setWorkspaces(response.workspaces)
        setError(null)
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return
        setError(errorMessage(err, "Could not load workspaces."))
        setWorkspaces([])
      })
    return () => controller.abort()
  }, [attempt])

  if (workspaces === null && !error) {
    return (
      <div className="flex h-full bg-shell">
        <LoadingState label="Loading workspaces" className="text-shell-muted" />
      </div>
    )
  }

  if (error && (!workspaces || workspaces.length === 0)) {
    return (
      <div className="flex h-full bg-shell">
        <ErrorState
          title="Couldn’t reach Connectify"
          description={error}
          action={
            <button
              type="button"
              onClick={() => {
                setWorkspaces(null)
                setError(null)
                setAttempt((n) => n + 1)
              }}
              className="h-8 rounded-md bg-shell-accent px-3 text-sm text-white hover:bg-shell-accent-hover"
            >
              Retry
            </button>
          }
        />
      </div>
    )
  }

  if (workspaces && workspaces.length > 0) {
    const last = sessionPrefs.getLastWorkspaceId()
    const match = last ? workspaces.find((item) => item.id === last) : undefined
    const target = match ?? workspaces[0]
    const lastChannel = sessionPrefs.getLastChannelId(target.id)
    const to = lastChannel ? `/w/${target.id}/c/${lastChannel}` : `/w/${target.id}`
    return <Navigate to={to} replace />
  }

  return <CreateWorkspaceScreen displayName={user?.displayName} />
}

function CreateWorkspaceScreen({
  displayName,
}: {
  displayName?: string
}) {
  const navigate = useNavigate()
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError("Name your workspace.")
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const created = await workspaceApi.create(trimmed)
      sessionPrefs.setLastWorkspaceId(created.id)
      navigate(`/w/${created.id}`, { replace: true })
    } catch (err) {
      setError(errorMessage(err, "Could not create the workspace."))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex h-full items-center justify-center bg-shell px-6 text-shell-fg">
      <div className="w-full max-w-md">
        <BrandLockup size="lg" className="mb-8" />
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          {displayName ? `Welcome, ${displayName}` : "Create a workspace"}
        </h1>
        <p className="mt-2 text-sm text-shell-muted">
          A workspace is your team’s home. You can invite people after it’s set up.
        </p>
        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
          <TextField
            id="first-workspace"
            label="Workspace name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Acme"
            maxLength={100}
            autoFocus
            error={error}
            className="h-10 border-shell-border bg-shell-panel/60 text-shell-fg placeholder:text-shell-subtle focus-visible:border-shell-accent focus-visible:ring-shell-accent/30"
          />
          <PrimaryButton
            disabled={submitting}
            className="h-10 w-full bg-shell-accent text-white hover:bg-shell-accent-hover"
          >
            {submitting ? "Creating…" : "Create workspace"}
          </PrimaryButton>
        </form>
      </div>
    </div>
  )
}

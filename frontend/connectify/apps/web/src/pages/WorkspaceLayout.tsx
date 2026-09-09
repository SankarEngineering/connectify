import { Navigate, useParams } from "react-router"

import { AppShell } from "@/components/shell/AppShell.tsx"
import { ErrorState } from "@/components/ui/StatusViews.tsx"
import { WorkspaceProvider, useWorkspace } from "@/context/WorkspaceProvider.tsx"
import { sessionPrefs } from "@/lib/storage.ts"
import { pickDefaultChannel } from "@/lib/chat-api.ts"

export function WorkspaceLayout() {
  const { workspaceId } = useParams()
  const id = Number(workspaceId)
  if (!Number.isFinite(id)) {
    return (
      <div className="flex h-full bg-background">
        <ErrorState
          title="Invalid workspace"
          description="That URL does not point at a workspace."
        />
      </div>
    )
  }

  return (
    <WorkspaceProvider key={id} workspaceId={id}>
      <WorkspaceRedirect id={id} />
    </WorkspaceProvider>
  )
}

function WorkspaceRedirect({ id }: { id: number }) {
  const { workspaceId, channelId } = useParams()
  const { channels, status, workspace } = useWorkspace()

  if (status === "ready" && workspace && !channelId) {
    const last = sessionPrefs.getLastChannelId(id)
    const lastMatch = last ? channels.find((channel) => channel.id === last) : undefined
    const fallback = lastMatch ?? pickDefaultChannel(channels)
    if (fallback) {
      return <Navigate to={`/w/${workspaceId}/c/${fallback.id}`} replace />
    }
  }

  return <AppShell />
}

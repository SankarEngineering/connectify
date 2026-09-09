const LAST_WORKSPACE_KEY = "connectify.lastWorkspaceId"

function lastChannelKey(workspaceId: number): string {
  return `connectify.lastChannel.${workspaceId}`
}

export const sessionPrefs = {
  getLastWorkspaceId(): number | null {
    const raw = localStorage.getItem(LAST_WORKSPACE_KEY)
    if (!raw) return null
    const id = Number(raw)
    return Number.isFinite(id) ? id : null
  },

  setLastWorkspaceId(id: number): void {
    localStorage.setItem(LAST_WORKSPACE_KEY, String(id))
  },

  getLastChannelId(workspaceId: number): number | null {
    const raw = localStorage.getItem(lastChannelKey(workspaceId))
    if (!raw) return null
    const id = Number(raw)
    return Number.isFinite(id) ? id : null
  },

  setLastChannelId(workspaceId: number, channelId: number): void {
    localStorage.setItem(lastChannelKey(workspaceId), String(channelId))
  },
}

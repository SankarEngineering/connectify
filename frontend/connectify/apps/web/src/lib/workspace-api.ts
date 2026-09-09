import { apiRequest } from "@/lib/api.ts"

/** Mirrors WorkspaceDTOs.WorkspaceResponse */
export interface Workspace {
  id: number
  name: string
  createdById: number
  createdByName: string
  createdAt: string | null
}

export type WorkspaceRole = "OWNER" | "ADMIN" | "MEMBER" | "VIEWER"

/** Mirrors WorkspaceDTOs.WorkspaceMemberResponse */
export interface WorkspaceMember {
  id: number
  userId: number
  userDisplayName: string
  userEmail: string
  role: WorkspaceRole
  joinedAt: string | null
}

interface WorkspaceListResponse {
  workspaces: Workspace[]
}

interface WorkspaceDetailResponse {
  workspace: Workspace
  members: WorkspaceMember[]
}

export const workspaceApi = {
  list: (signal?: AbortSignal) =>
    apiRequest<WorkspaceListResponse>("/api/workspaces", { signal }),

  get: (workspaceId: number, signal?: AbortSignal) =>
    apiRequest<WorkspaceDetailResponse>(`/api/workspaces/${workspaceId}`, {
      signal,
    }),

  create: (name: string) =>
    apiRequest<Workspace>("/api/workspaces", {
      method: "POST",
      body: { name },
    }),

  members: (workspaceId: number, signal?: AbortSignal) =>
    apiRequest<WorkspaceMember[]>(`/api/workspaces/${workspaceId}/members`, {
      signal,
    }),
}

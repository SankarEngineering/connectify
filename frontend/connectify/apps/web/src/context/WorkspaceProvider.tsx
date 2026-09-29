/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { useNavigate } from "react-router"

import { useAuth } from "@/context/AuthProvider.tsx"
import { ApiError, errorMessage } from "@/lib/api.ts"
import {
  chatApi,
  isDirectMessage,
  isGroupConversation,
  isWorkspaceChannel,
  pickDefaultChannel,
  type Channel,
} from "@/lib/chat-api.ts"
import {
  connectChatSocket,
  onChatMessage,
  onViewedChannel,
  viewedChannel,
  type ChatSocketHandle,
} from "@/lib/chat-socket.ts"
import { sessionPrefs } from "@/lib/storage.ts"
import {
  workspaceApi,
  type Workspace,
  type WorkspaceMember,
} from "@/lib/workspace-api.ts"

export type LoadState = "loading" | "ready" | "error"

interface WorkspaceContextValue {
  workspace: Workspace | null
  workspaces: Workspace[]
  members: WorkspaceMember[]
  channels: Channel[]
  status: LoadState
  error: string | null
  refresh: () => Promise<void>
  createChannel: (name: string, options?: { isPrivate?: boolean }) => Promise<Channel>
  createWorkspace: (name: string) => Promise<Workspace>
  openDm: (otherUserId: number) => Promise<Channel>
  createGroup: (name: string, memberIds: number[]) => Promise<Channel>
  switchWorkspace: (workspaceId: number) => void
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

interface ProviderProps {
  workspaceId: number
  children: ReactNode
}

const CHANNEL_POLL_MS = 12_000

export function WorkspaceProvider({ workspaceId, children }: ProviderProps) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const userIdRef = useRef<number | null>(null)
  const channelsRef = useRef<Channel[]>([])
  const socketRef = useRef<ChatSocketHandle | null>(null)

  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [members, setMembers] = useState<WorkspaceMember[]>([])
  const [channels, setChannels] = useState<Channel[]>([])
  const [status, setStatus] = useState<LoadState>("loading")
  const [error, setError] = useState<string | null>(null)

  const applyPayload = useCallback(
    (list: Workspace[], detail: Workspace, memberList: WorkspaceMember[], recents: Channel[]) => {
      setWorkspaces(list)
      setWorkspace(detail)
      setMembers(memberList)
      setChannels(recents)
      setStatus("ready")
      setError(null)
      sessionPrefs.setLastWorkspaceId(workspaceId)
    },
    [workspaceId]
  )

  const load = useCallback(
    (signal?: AbortSignal, background = false) =>
      Promise.all([
        workspaceApi.list(signal),
        workspaceApi.get(workspaceId, signal),
        chatApi.listWorkspaceChannels(workspaceId, signal).catch(() => null),
        chatApi.listRecent(workspaceId, signal).catch(() => ({ channels: [] as Channel[] })),
      ])
        .then(([list, detail, named, recents]) => {
          const fromContract = named?.channels ?? []
          const fromRecent = recents.channels
          // Named directory may 500; fall back to recent CHANNEL rooms only.
          // GROUPs always come from recent/DM-style APIs, never as #channels.
          const rooms = (
            fromContract.length > 0 ? fromContract : fromRecent
          ).filter((channel) => isWorkspaceChannel(channel))
          const conversations = fromRecent.filter(
            (channel) => isDirectMessage(channel) || isGroupConversation(channel)
          )
          const openId = viewedChannel()
          const merged = mergeChannels(rooms, conversations).map((channel) =>
            channel.id === openId ? { ...channel, unreadCount: 0 } : channel
          )
          applyPayload(list.workspaces, detail.workspace, detail.members, merged)
          const last = sessionPrefs.getLastChannelId(workspaceId)
          if (last && !merged.some((channel) => channel.id === last)) {
            const fallback = pickDefaultChannel(merged)
            if (fallback) sessionPrefs.setLastChannelId(workspaceId, fallback.id)
          }
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") return
          if (!background) {
            setStatus("error")
            setError(errorMessage(err, "Could not load this workspace."))
          }
          if (err instanceof ApiError && err.status === 401) return
        }),
    [applyPayload, workspaceId]
  )

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void load(undefined, true)
      }
    }, CHANNEL_POLL_MS)
    return () => window.clearInterval(timer)
  }, [load])

  useEffect(() => {
    userIdRef.current = user?.id ?? null
  }, [user])

  useEffect(() => {
    channelsRef.current = channels
  }, [channels])

  useEffect(() => {
    const socket = connectChatSocket(() => channelsRef.current.map((channel) => channel.id))
    socketRef.current = socket
    const stop = onChatMessage((message) => {
      const viewing = viewedChannel() === message.channelId
      const own = message.senderId === userIdRef.current
      setChannels((current) =>
        current.map((channel) => {
          if (channel.id !== message.channelId) return channel
          return {
            ...channel,
            lastMessageAt: message.sentAt,
            lastMessageContent: message.content,
            lastMessageSenderName: message.senderName,
            unreadCount: viewing || own ? 0 : channel.unreadCount + 1,
          }
        })
      )
    })
    return () => {
      stop()
      socket.close()
      socketRef.current = null
    }
  }, [workspaceId])

  useEffect(() => {
    socketRef.current?.sync()
  }, [channels])

  useEffect(() => {
    return onViewedChannel((channelId) => {
      if (channelId == null) return
      setChannels((current) =>
        current.map((channel) =>
          channel.id === channelId ? { ...channel, unreadCount: 0 } : channel
        )
      )
    })
  }, [])

  const refresh = useCallback(() => load(undefined, true), [load])

  const createChannel = useCallback(
    async (name: string, options?: { isPrivate?: boolean }) => {
      const channel = await chatApi.createChannel(workspaceId, name, options)
      setChannels((current) => {
        if (current.some((item) => item.id === channel.id)) return current
        return [...current, channel]
      })
      return channel
    },
    [workspaceId]
  )

  const createWorkspace = useCallback(async (name: string) => {
    const created = await workspaceApi.create(name)
    setWorkspaces((current) => [...current, created])
    return created
  }, [])

  const upsertChannel = useCallback((channel: Channel) => {
    setChannels((current) => {
      if (current.some((item) => item.id === channel.id)) {
        return current.map((item) => (item.id === channel.id ? channel : item))
      }
      return [...current, channel]
    })
  }, [])

  const openDm = useCallback(
    async (otherUserId: number) => {
      const channel = await chatApi.createDm(workspaceId, otherUserId)
      upsertChannel(channel)
      return channel
    },
    [upsertChannel, workspaceId]
  )

  const createGroup = useCallback(
    async (name: string, memberIds: number[]) => {
      const channel = await chatApi.createGroup(workspaceId, name, memberIds)
      upsertChannel(channel)
      return channel
    },
    [upsertChannel, workspaceId]
  )

  const switchWorkspace = useCallback(
    (id: number) => {
      sessionPrefs.setLastWorkspaceId(id)
      navigate(`/w/${id}`)
    },
    [navigate]
  )

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      workspace,
      workspaces,
      members,
      channels,
      status,
      error,
      refresh,
      createChannel,
      createWorkspace,
      openDm,
      createGroup,
      switchWorkspace,
    }),
    [
      workspace,
      workspaces,
      members,
      channels,
      status,
      error,
      refresh,
      createChannel,
      createWorkspace,
      openDm,
      createGroup,
      switchWorkspace,
    ]
  )

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

function mergeChannels(named: Channel[], dms: Channel[]): Channel[] {
  const byId = new Map<number, Channel>()
  for (const channel of named) byId.set(channel.id, channel)
  for (const channel of dms) byId.set(channel.id, channel)
  return [...byId.values()]
}

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext)
  if (!context) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider")
  }
  return context
}

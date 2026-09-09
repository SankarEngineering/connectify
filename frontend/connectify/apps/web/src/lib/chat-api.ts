import { apiRequest } from "@/lib/api.ts"

export type ChannelType = "DM" | "GROUP" | "CHANNEL" | "ANNOUNCEMENT"
export type MessageStatus = "SENT" | "DELIVERED" | "READ"

export interface ChannelMemberInfo {
  userId: number
  displayName: string
  username: string | null
  isOnline: boolean
  lastSeen: string | null
}

/** Mirrors ChatDTOs.ChannelResponse */
export interface Channel {
  id: number
  workspaceId: number
  name: string
  type: ChannelType
  isPrivate: boolean
  createdAt: string | null
  lastMessageAt: string | null
  lastMessageContent: string | null
  lastMessageSenderName: string | null
  unreadCount: number
  members: ChannelMemberInfo[]
}

export interface Attachment {
  id: number
  url: string
  thumbnailUrl: string | null
  fileName: string
  mimeType: string
  sizeBytes: number
  isImage: boolean
  isVideo: boolean
  isAudio: boolean
  uploadedAt: string | null
}

/** Mirrors ChatDTOs.MessageResponse */
export interface ChatMessage {
  id: number
  channelId: number
  senderId: number
  senderName: string
  senderUsername: string | null
  content: string
  sentAt: string
  replyToId: number | null
  replyToContent: string | null
  status: MessageStatus
  attachments: Attachment[]
}

interface MessageListResponse {
  messages: ChatMessage[]
  hasMore: boolean
}

interface ChannelListResponse {
  channels: Channel[]
}

interface RecentChatsResponse {
  channels: Channel[]
}

/** Named workspace channels (`CHANNEL` / `ANNOUNCEMENT`), not DMs or ad-hoc GROUPs. */
export function isWorkspaceChannel(channel: Pick<Channel, "type"> | ChannelType): boolean {
  const type = typeof channel === "string" ? channel : channel.type
  return type === "CHANNEL" || type === "ANNOUNCEMENT"
}

export function isDirectMessage(channel: Pick<Channel, "type"> | ChannelType): boolean {
  const type = typeof channel === "string" ? channel : channel.type
  return type === "DM"
}

/** Ad-hoc GROUP conversations from `/api/chat/group`, not named `#channel` rooms. */
export function isGroupConversation(channel: Pick<Channel, "type"> | ChannelType): boolean {
  const type = typeof channel === "string" ? channel : channel.type
  return type === "GROUP"
}

/** Prefer #general, then any named channel, then whatever is left. */
export function pickDefaultChannel(channels: Channel[]): Channel | undefined {
  return (
    channels.find((channel) => isWorkspaceChannel(channel) && channel.name === "general") ??
    channels.find((channel) => isWorkspaceChannel(channel)) ??
    channels[0]
  )
}

export const chatApi = {
  /** Public + private-membership named channels. DMs are omitted. */
  listWorkspaceChannels: (workspaceId: number, signal?: AbortSignal) =>
    apiRequest<ChannelListResponse>(`/api/workspaces/${workspaceId}/channels`, {
      signal,
    }),

  /** Recent conversations including DMs. Used only to populate the DM list. */
  listRecent: (workspaceId: number, signal?: AbortSignal) =>
    apiRequest<RecentChatsResponse>(`/api/chat/workspaces/${workspaceId}/recent`, {
      signal,
    }),

  getChannel: (channelId: number, signal?: AbortSignal) =>
    apiRequest<Channel>(`/api/channels/${channelId}`, { signal }),

  createChannel: (
    workspaceId: number,
    name: string,
    { isPrivate = false, memberIds = [] }: { isPrivate?: boolean; memberIds?: number[] } = {}
  ) =>
    apiRequest<Channel>(`/api/workspaces/${workspaceId}/channels`, {
      method: "POST",
      body: { name, isPrivate, memberIds },
    }),

  joinChannel: (channelId: number) =>
    apiRequest<void>(`/api/channels/${channelId}/join`, { method: "POST" }),

  createDm: (workspaceId: number, otherUserId: number) =>
    apiRequest<Channel>("/api/chat/dm", {
      method: "POST",
      body: { workspaceId, otherUserId },
    }),

  createGroup: (workspaceId: number, name: string, memberIds: number[]) =>
    apiRequest<Channel>("/api/chat/group", {
      method: "POST",
      body: { workspaceId, name, type: "GROUP", memberIds },
    }),

  listMessages: (
    channelId: number,
    page = 0,
    size = 50,
    signal?: AbortSignal
  ) =>
    apiRequest<MessageListResponse>(
      `/api/chat/channels/${channelId}/messages?page=${page}&size=${size}`,
      { signal }
    ),

  sendMessage: (channelId: number, content: string) =>
    apiRequest<ChatMessage>("/api/chat/messages", {
      method: "POST",
      body: {
        channelId,
        content,
        idempotentKey: crypto.randomUUID(),
      },
    }),

  markRead: (channelId: number) =>
    apiRequest<void>(`/api/chat/channels/${channelId}/read`, { method: "POST" }),
}

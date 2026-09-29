import { Client, type IMessage } from "@stomp/stompjs"

import type { ChatMessage, MessageStatus } from "@/lib/chat-api.ts"

type MessageListener = (message: ChatMessage) => void
type ConnectionListener = (connected: boolean) => void

const messageListeners = new Set<MessageListener>()
const connectionListeners = new Set<ConnectionListener>()
const viewedListeners = new Set<(channelId: number | null) => void>()
let viewedChannelId: number | null = null

export interface ChatSocketHandle {
  sync: () => void
  close: () => void
}

/** Channel currently on screen. Unread badges stay clear while it is open. */
export function setViewedChannel(channelId: number | null) {
  viewedChannelId = Number.isFinite(channelId) ? channelId : null
  for (const listener of viewedListeners) listener(viewedChannelId)
}

export function onViewedChannel(listener: (channelId: number | null) => void): () => void {
  viewedListeners.add(listener)
  return () => {
    viewedListeners.delete(listener)
  }
}

export function viewedChannel(): number | null {
  return viewedChannelId
}

export function onChatMessage(listener: MessageListener): () => void {
  messageListeners.add(listener)
  return () => {
    messageListeners.delete(listener)
  }
}

/** Fires when the STOMP session connects, and again if the socket drops. */
export function onChatConnection(listener: ConnectionListener): () => void {
  connectionListeners.add(listener)
  return () => {
    connectionListeners.delete(listener)
  }
}

function brokerUrl(): string {
  const configured = import.meta.env.VITE_API_URL
  const httpOrigin =
    typeof configured === "string" && configured.length > 0
      ? configured.replace(/\/$/, "")
      : window.location.origin
  const url = new URL(httpOrigin)
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:"
  url.pathname = "/ws/stomp"
  url.search = ""
  url.hash = ""
  return url.toString()
}

function isMessageStatus(value: unknown): value is MessageStatus {
  return value === "SENT" || value === "DELIVERED" || value === "READ"
}

function parseNewMessage(body: string): ChatMessage | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(body)
  } catch {
    return null
  }
  if (!parsed || typeof parsed !== "object") return null
  const envelope = parsed as { type?: unknown; payload?: unknown }
  if (envelope.type !== "NEW_MESSAGE" || !envelope.payload || typeof envelope.payload !== "object") {
    return null
  }
  const payload = envelope.payload as Partial<ChatMessage>
  if (typeof payload.id !== "number" || typeof payload.channelId !== "number") return null
  return {
    id: payload.id,
    channelId: payload.channelId,
    senderId: typeof payload.senderId === "number" ? payload.senderId : 0,
    senderName: typeof payload.senderName === "string" ? payload.senderName : "",
    senderUsername: payload.senderUsername ?? null,
    content: typeof payload.content === "string" ? payload.content : "",
    sentAt: typeof payload.sentAt === "string" ? payload.sentAt : new Date().toISOString(),
    replyToId: payload.replyToId ?? null,
    replyToContent: payload.replyToContent ?? null,
    status: isMessageStatus(payload.status) ? payload.status : "SENT",
    attachments: Array.isArray(payload.attachments) ? payload.attachments : [],
  }
}

/**
 * One STOMP session for the open workspace. Subscribes to each known channel
 * topic. Call `sync` when the channel list changes.
 */
export function connectChatSocket(getChannelIds: () => number[]): ChatSocketHandle {
  const subscriptions = new Map<number, { unsubscribe: () => void }>()
  let closed = false

  const client = new Client({
    brokerURL: brokerUrl(),
    reconnectDelay: 2000,
    heartbeatIncoming: 10_000,
    heartbeatOutgoing: 10_000,
  })

  function notifyConnection(connected: boolean) {
    for (const listener of connectionListeners) listener(connected)
  }

  function deliver(frame: IMessage) {
    const message = parseNewMessage(frame.body)
    if (!message) return
    for (const listener of messageListeners) listener(message)
  }

  function sync() {
    if (closed || !client.connected) return
    const wanted = new Set(getChannelIds().filter((id) => Number.isFinite(id)))
    for (const [id, subscription] of subscriptions) {
      if (wanted.has(id)) continue
      subscription.unsubscribe()
      subscriptions.delete(id)
    }
    for (const id of wanted) {
      if (subscriptions.has(id)) continue
      subscriptions.set(id, client.subscribe(`/topic/channel.${id}`, deliver))
    }
  }

  client.onConnect = () => {
    if (closed) return
    sync()
    notifyConnection(true)
  }

  client.onWebSocketClose = () => {
    subscriptions.clear()
    if (!closed) notifyConnection(false)
  }

  client.onStompError = () => {
    if (!closed) notifyConnection(false)
  }

  client.activate()

  return {
    sync,
    close() {
      closed = true
      subscriptions.clear()
      notifyConnection(false)
      void client.deactivate()
    },
  }
}

import { Hash, Lock, Menu, Users } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { useOutletContext, useParams } from "react-router"

import { Composer } from "@/components/chat/Composer.tsx"
import { MessageList } from "@/components/chat/MessageList.tsx"
import type { ShellOutletContext } from "@/components/shell/AppShell.tsx"
import { ErrorState, LoadingState } from "@/components/ui/StatusViews.tsx"
import { useWorkspace } from "@/context/WorkspaceProvider.tsx"
import { errorMessage } from "@/lib/api.ts"
import { chatApi, isWorkspaceChannel, type Channel, type ChatMessage } from "@/lib/chat-api.ts"
import { onChatConnection, onChatMessage, setViewedChannel } from "@/lib/chat-socket.ts"
import { sessionPrefs } from "@/lib/storage.ts"

const DISCONNECT_POLL_MS = 6_000
const PAGE_SIZE = 50

export function ChannelView() {
  const { channelId } = useParams()
  return <ChannelPane key={channelId} />
}

function ChannelPane() {
  const { workspaceId, channelId } = useParams()
  const { channels, workspace, refresh } = useWorkspace()
  const { membersOpen, setMembersOpen, setSidebarOpen } =
    useOutletContext<ShellOutletContext>()

  const numericChannelId = Number(channelId)
  const numericWorkspaceId = Number(workspaceId)
  const fromList = channels.find((item) => item.id === numericChannelId) ?? null

  const [channel, setChannel] = useState<Channel | null>(null)
  const [channelError, setChannelError] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sendError, setSendError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [stickToken, setStickToken] = useState(0)

  const loadLatest = useCallback(
    (signal?: AbortSignal, background = false) => {
      if (!Number.isFinite(numericChannelId)) return Promise.resolve()
      return Promise.all([
        chatApi.getChannel(numericChannelId, signal),
        chatApi.listMessages(numericChannelId, 0, PAGE_SIZE, signal),
      ])
        .then(([detail, list]) => {
          setChannel(detail)
          setMessages((current) =>
            background ? mergeMessages(current, list.messages) : list.messages
          )
          setHasMore(list.hasMore)
          if (!background) {
            setPage(0)
            setLoading(false)
            setError(null)
            setChannelError(null)
          }
          if (Number.isFinite(numericWorkspaceId)) {
            sessionPrefs.setLastChannelId(numericWorkspaceId, numericChannelId)
          }
          void chatApi.markRead(numericChannelId).catch(() => undefined)
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") return
          if (!background) {
            setLoading(false)
            setError(errorMessage(err, "Could not load this channel."))
            setChannelError(errorMessage(err, "Channel unavailable."))
          }
        })
    },
    [numericChannelId, numericWorkspaceId]
  )

  useEffect(() => {
    const controller = new AbortController()
    void loadLatest(controller.signal)
    return () => controller.abort()
  }, [loadLatest])

  useEffect(() => {
    if (!Number.isFinite(numericChannelId)) return
    setViewedChannel(numericChannelId)
    return () => setViewedChannel(null)
  }, [numericChannelId])

  useEffect(() => {
    if (!Number.isFinite(numericChannelId)) return
    return onChatMessage((message) => {
      if (message.channelId !== numericChannelId) return
      setMessages((current) => mergeMessages(current, [message]))
      setStickToken((token) => token + 1)
      void chatApi.markRead(numericChannelId).catch(() => undefined)
    })
  }, [numericChannelId])

  useEffect(() => {
    let timer: number | undefined
    const stop = onChatConnection((connected) => {
      if (timer !== undefined) {
        window.clearInterval(timer)
        timer = undefined
      }
      if (connected) {
        void loadLatest(undefined, true)
        return
      }
      timer = window.setInterval(() => {
        if (document.visibilityState === "visible") {
          void loadLatest(undefined, true)
        }
      }, DISCONNECT_POLL_MS)
    })
    return () => {
      stop()
      if (timer !== undefined) window.clearInterval(timer)
    }
  }, [loadLatest])

  async function handleLoadOlder() {
    if (!Number.isFinite(numericChannelId) || loadingMore) return
    setLoadingMore(true)
    try {
      const nextPage = page + 1
      const list = await chatApi.listMessages(numericChannelId, nextPage, PAGE_SIZE)
      setMessages((current) => mergeMessages(list.messages, current))
      setHasMore(list.hasMore)
      setPage(nextPage)
    } catch (err) {
      setError(errorMessage(err, "Could not load earlier messages."))
    } finally {
      setLoadingMore(false)
    }
  }

  async function handleSend(content: string) {
    if (!Number.isFinite(numericChannelId)) return
    setSending(true)
    setSendError(null)
    try {
      const sent = await chatApi.sendMessage(numericChannelId, content)
      setMessages((current) => mergeMessages(current, [sent]))
      setStickToken((n) => n + 1)
      void refresh()
    } catch (err) {
      setSendError(errorMessage(err, "Message was not sent."))
      throw err
    } finally {
      setSending(false)
    }
  }

  if (!Number.isFinite(numericChannelId)) {
    return (
      <ErrorState
        title="Invalid channel"
        description="That link does not point at a channel."
      />
    )
  }

  const display = channel ?? fromList
  const title = display?.name ?? "Channel"
  const named = display ? isWorkspaceChannel(display) : false
  const prefix = named ? "#" : ""
  const ChannelIcon = named ? (display?.isPrivate ? Lock : Hash) : Users

  return (
    <section className="flex min-w-0 flex-1 flex-col" aria-label={title}>
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
        <button
          type="button"
          className="rounded-md p-1 text-muted-foreground hover:bg-muted md:hidden"
          aria-label="Open channel list"
          onClick={() => setSidebarOpen(true)}
        >
          <Menu className="size-4" aria-hidden />
        </button>
        <ChannelIcon className="size-4 text-muted-foreground" aria-hidden />
        <h1 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h1>
        {workspace ? (
          <p className="hidden text-xs text-muted-foreground sm:block">{workspace.name}</p>
        ) : null}
        <button
          type="button"
          aria-pressed={membersOpen}
          aria-label={membersOpen ? "Hide members" : "Show members"}
          onClick={() => setMembersOpen((open) => !open)}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Users className="size-4" aria-hidden />
        </button>
      </header>

      <div id="main-transcript" className="flex min-h-0 flex-1 flex-col">
        {channelError && !display ? (
          <ErrorState
            title="Channel not found"
            description={channelError}
            action={
              <button type="button" onClick={() => void loadLatest()} className="text-sm text-primary">
                Retry
              </button>
            }
          />
        ) : (
          <MessageList
            messages={messages}
            loading={loading}
            error={error}
            hasMore={hasMore}
            loadingMore={loadingMore}
            onRetry={() => void loadLatest()}
            onLoadOlder={() => void handleLoadOlder()}
            emptyChannelName={`${prefix}${title}`}
            stickToBottomToken={stickToken}
          />
        )}
      </div>

      <Composer
        channelName={`${prefix}${title}`}
        sending={sending}
        error={sendError}
        disabled={!display}
        onSend={handleSend}
      />
    </section>
  )
}

function mergeMessages(left: ChatMessage[], right: ChatMessage[]): ChatMessage[] {
  const map = new Map<number, ChatMessage>()
  for (const message of left) map.set(message.id, message)
  for (const message of right) map.set(message.id, message)
  return [...map.values()].sort(
    (a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime()
  )
}

export function ChannelPlaceholder() {
  const { setSidebarOpen, setMembersOpen, membersOpen } =
    useOutletContext<ShellOutletContext>()
  const { channels, status } = useWorkspace()

  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-12 items-center gap-2 border-b border-border px-3">
        <button
          type="button"
          className="rounded-md p-1 text-muted-foreground hover:bg-muted md:hidden"
          aria-label="Open channel list"
          onClick={() => setSidebarOpen(true)}
        >
          <Menu className="size-4" aria-hidden />
        </button>
        <h1 className="flex-1 text-sm font-semibold">Select a channel</h1>
        <button
          type="button"
          aria-pressed={membersOpen}
          aria-label={membersOpen ? "Hide members" : "Show members"}
          onClick={() => setMembersOpen((open) => !open)}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
        >
          <Users className="size-4" aria-hidden />
        </button>
      </header>
      <div id="main-transcript" className="flex flex-1 items-center justify-center px-6">
        {status === "loading" ? (
          <LoadingState label="Loading channels" />
        ) : (
          <div className="max-w-sm text-center">
            <p className="text-sm font-medium">Pick a conversation</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {channels.length === 0
                ? "Create a channel from the sidebar to start talking."
                : "Choose a channel or direct message from the left."}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

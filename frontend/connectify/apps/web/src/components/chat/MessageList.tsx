import { Hash } from "lucide-react"
import { useEffect, useMemo, useRef } from "react"

import { Avatar } from "@/components/ui/Avatar.tsx"
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StatusViews.tsx"
import type { ChatMessage } from "@/lib/chat-api.ts"
import { dayKey, formatDayLabel, formatTime } from "@/lib/format.ts"

interface MessageListProps {
  messages: ChatMessage[]
  loading: boolean
  error: string | null
  hasMore: boolean
  loadingMore: boolean
  onRetry: () => void
  onLoadOlder: () => void
  emptyChannelName: string
  stickToBottomToken: number
}

const GROUP_WINDOW_MS = 5 * 60 * 1000

export function MessageList({
  messages,
  loading,
  error,
  hasMore,
  loadingMore,
  onRetry,
  onLoadOlder,
  emptyChannelName,
  stickToBottomToken,
}: MessageListProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const nearBottomRef = useRef(true)

  function handleScroll() {
    const el = scrollerRef.current
    if (!el) return
    nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 96
  }

  useEffect(() => {
    if (nearBottomRef.current) {
      bottomRef.current?.scrollIntoView({ block: "end" })
    }
  }, [messages, stickToBottomToken])

  const items = useMemo(() => buildItems(messages), [messages])

  if (loading && messages.length === 0) {
    return <LoadingState label="Loading messages" />
  }

  if (error && messages.length === 0) {
    return (
      <ErrorState
        title="Couldn’t load messages"
        description={error}
        action={
          <button type="button" onClick={onRetry} className="text-sm text-primary">
            Retry
          </button>
        }
      />
    )
  }

  if (messages.length === 0) {
    return (
      <EmptyState
        icon={Hash}
        title={`This is the start of ${emptyChannelName}`}
        description="Send a message to get the conversation going."
      />
    )
  }

  return (
    <div
      ref={scrollerRef}
      onScroll={handleScroll}
      className="min-h-0 flex-1 overflow-y-auto"
      role="log"
      aria-live="polite"
      aria-relevant="additions"
    >
      <div className="flex justify-center py-3">
        {hasMore ? (
          <button
            type="button"
            onClick={onLoadOlder}
            disabled={loadingMore}
            className="rounded-md border border-border px-3 py-1 text-xs text-muted-foreground hover:bg-muted disabled:opacity-60"
          >
            {loadingMore ? "Loading…" : "Load earlier messages"}
          </button>
        ) : (
          <span className="text-[11px] text-muted-foreground">Beginning of conversation</span>
        )}
      </div>

      {items.map((item) => {
        if (item.kind === "day") {
          return (
            <div key={item.key} className="relative my-3 flex items-center px-4">
              <div className="h-px flex-1 bg-border" />
              <span className="px-3 text-[11px] font-medium text-muted-foreground">
                {item.label}
              </span>
              <div className="h-px flex-1 bg-border" />
            </div>
          )
        }

        const { message, grouped } = item
        if (grouped) {
          return (
            <article
              key={message.id}
              className="group flex gap-2 px-4 py-0.5 hover:bg-muted/40"
            >
              <span className="w-8 shrink-0 pt-0.5 text-center text-[10px] text-transparent group-hover:text-muted-foreground">
                {formatTime(message.sentAt)}
              </span>
              <p className="min-w-0 flex-1 text-[13px] leading-5 break-words whitespace-pre-wrap">
                {message.content}
              </p>
            </article>
          )
        }

        return (
          <article key={message.id} className="flex gap-2 px-4 py-1.5 hover:bg-muted/40">
            <Avatar name={message.senderName} seed={message.senderId} size="sm" className="mt-0.5" />
            <div className="min-w-0 flex-1">
              <header className="flex items-baseline gap-2">
                <span className="text-[13px] font-semibold">{message.senderName}</span>
                <time dateTime={message.sentAt} className="text-[11px] text-muted-foreground">
                  {formatTime(message.sentAt)}
                </time>
              </header>
              <p className="text-[13px] leading-5 break-words whitespace-pre-wrap">
                {message.content}
              </p>
            </div>
          </article>
        )
      })}
      <div ref={bottomRef} />
    </div>
  )
}

type TranscriptItem =
  | { kind: "day"; key: string; label: string }
  | { kind: "message"; key: string; message: ChatMessage; grouped: boolean }

function buildItems(messages: ChatMessage[]): TranscriptItem[] {
  const items: TranscriptItem[] = []
  let lastDay = ""
  let lastSender: number | null = null
  let lastTime = 0

  for (const message of messages) {
    const day = dayKey(message.sentAt)
    if (day !== lastDay) {
      items.push({ kind: "day", key: `day-${day}`, label: formatDayLabel(message.sentAt) })
      lastDay = day
      lastSender = null
    }
    const ts = new Date(message.sentAt).getTime()
    const grouped =
      lastSender === message.senderId && ts - lastTime < GROUP_WINDOW_MS
    items.push({
      kind: "message",
      key: `msg-${message.id}`,
      message,
      grouped,
    })
    lastSender = message.senderId
    lastTime = ts
  }
  return items
}

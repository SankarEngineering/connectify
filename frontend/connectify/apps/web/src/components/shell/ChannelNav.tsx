import { Hash, Lock, Plus, Search, Users } from "lucide-react"
import { NavLink, useParams } from "react-router"

import { Avatar } from "@/components/ui/Avatar.tsx"
import {
  isDirectMessage,
  isGroupConversation,
  isWorkspaceChannel,
  type Channel,
} from "@/lib/chat-api.ts"
import { cn } from "@workspace/ui/lib/utils"

interface ChannelNavProps {
  workspaceId: number
  channels: Channel[]
  query: string
  onQueryChange: (value: string) => void
  onCreateChannel: () => void
  onStartDm: () => void
  onCreateGroup: () => void
  onNavigate?: () => void
}

export function ChannelNav({
  workspaceId,
  channels,
  query,
  onQueryChange,
  onCreateChannel,
  onStartDm,
  onCreateGroup,
  onNavigate,
}: ChannelNavProps) {
  const { channelId } = useParams()
  const selected = channelId ? Number(channelId) : null
  const q = query.trim().toLowerCase()

  const rooms = channels
    .filter((channel) => isWorkspaceChannel(channel))
    .slice()
    .sort((a, b) => {
      if (a.name === "general") return -1
      if (b.name === "general") return 1
      return a.name.localeCompare(b.name)
    })
  const groups = channels.filter((channel) => isGroupConversation(channel))
  const dms = channels.filter((channel) => isDirectMessage(channel))

  const visibleRooms = q
    ? rooms.filter((channel) => channel.name.toLowerCase().includes(q))
    : rooms
  const visibleGroups = q
    ? groups.filter((channel) => channel.name.toLowerCase().includes(q))
    : groups
  const visibleDms = q
    ? dms.filter((channel) => channel.name.toLowerCase().includes(q))
    : dms

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-3 py-2">
        <label className="relative block">
          <span className="sr-only">Find a conversation</span>
          <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-shell-subtle" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Find a conversation"
            className="h-8 w-full rounded-md border border-shell-border bg-shell-panel pr-2 pl-7 text-xs text-shell-fg outline-none placeholder:text-shell-subtle focus-visible:border-shell-accent focus-visible:ring-3 focus-visible:ring-shell-accent/30"
          />
        </label>
      </div>

      <nav aria-label="Channels" className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        <SectionHeader label="Channels" onAdd={onCreateChannel} addLabel="Create a channel" />
        {visibleRooms.length === 0 ? (
          <p className="px-2 py-1 text-xs text-shell-subtle">
            {q ? "No matching channels." : "No channels yet."}
          </p>
        ) : (
          <ul className="flex flex-col gap-px">
            {visibleRooms.map((channel) => (
              <li key={channel.id}>
                <ChannelLink
                  workspaceId={workspaceId}
                  channel={channel}
                  selected={selected === channel.id}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        )}

        <SectionHeader label="Groups" onAdd={onCreateGroup} addLabel="New group" />
        {visibleGroups.length === 0 ? (
          <p className="px-2 py-1 text-xs text-shell-subtle">
            {q ? "No matching groups." : "Start a group with teammates."}
          </p>
        ) : (
          <ul className="flex flex-col gap-px">
            {visibleGroups.map((channel) => (
              <li key={channel.id}>
                <ChannelLink
                  workspaceId={workspaceId}
                  channel={channel}
                  selected={selected === channel.id}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        )}

        <SectionHeader label="Direct messages" onAdd={onStartDm} addLabel="New direct message" />
        {visibleDms.length === 0 ? (
          <p className="px-2 py-1 text-xs text-shell-subtle">
            {q ? "No matching conversations." : "Message a teammate to start a DM."}
          </p>
        ) : (
          <ul className="flex flex-col gap-px">
            {visibleDms.map((channel) => (
              <li key={channel.id}>
                <ChannelLink
                  workspaceId={workspaceId}
                  channel={channel}
                  selected={selected === channel.id}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        )}
      </nav>
    </div>
  )
}

function SectionHeader({
  label,
  onAdd,
  addLabel,
}: {
  label: string
  onAdd: () => void
  addLabel: string
}) {
  return (
    <div className="mt-3 mb-1 flex items-center justify-between px-2">
      <p className="text-[11px] font-semibold tracking-wide text-shell-subtle uppercase">
        {label}
      </p>
      <button
        type="button"
        onClick={onAdd}
        aria-label={addLabel}
        title={addLabel}
        className="rounded p-0.5 text-shell-subtle hover:bg-shell-hover hover:text-shell-fg focus-visible:outline-2 focus-visible:outline-shell-accent"
      >
        <Plus className="size-3.5" aria-hidden />
      </button>
    </div>
  )
}

function ChannelLink({
  workspaceId,
  channel,
  selected,
  onNavigate,
}: {
  workspaceId: number
  channel: Channel
  selected: boolean
  onNavigate?: () => void
}) {
  const dm = isDirectMessage(channel)
  const group = isGroupConversation(channel)
  const Icon = channel.isPrivate ? Lock : Hash
  const other = dm
    ? channel.members.find((member) => member.displayName === channel.name) ??
      channel.members[0]
    : null

  return (
    <NavLink
      to={`/w/${workspaceId}/c/${channel.id}`}
      aria-current={selected ? "page" : undefined}
      onClick={onNavigate}
      className={cn(
        "flex items-center gap-2 rounded-md px-2 py-1 text-[13px] text-shell-muted hover:bg-shell-hover hover:text-shell-fg",
        selected && "bg-shell-active font-medium text-shell-fg"
      )}
    >
      {dm ? (
        <Avatar
          name={channel.name}
          seed={other?.userId ?? channel.id}
          size="sm"
          className="scale-90"
        />
      ) : group ? (
        <Users className="size-3.5 shrink-0 opacity-70" aria-hidden />
      ) : (
        <Icon className="size-3.5 shrink-0 opacity-70" aria-hidden />
      )}
      <span className="min-w-0 flex-1 truncate">{channel.name}</span>
      {channel.unreadCount > 0 ? (
        <span className="rounded-full bg-shell-accent px-1.5 text-[10px] font-semibold text-white">
          {channel.unreadCount > 99 ? "99+" : channel.unreadCount}
        </span>
      ) : null}
    </NavLink>
  )
}

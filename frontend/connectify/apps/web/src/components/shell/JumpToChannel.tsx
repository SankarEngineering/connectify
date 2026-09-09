import { Hash } from "lucide-react"
import { useMemo, useState, type KeyboardEvent } from "react"
import { useNavigate } from "react-router"

import { Modal } from "@/components/ui/Modal.tsx"
import { useWorkspace } from "@/context/WorkspaceProvider.tsx"
import { isWorkspaceChannel } from "@/lib/chat-api.ts"

interface JumpToChannelProps {
  open: boolean
  onClose: () => void
}

export function JumpToChannel({ open, onClose }: JumpToChannelProps) {
  const { channels, workspace } = useWorkspace()
  const navigate = useNavigate()
  const [query, setQuery] = useState("")
  const [index, setIndex] = useState(0)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q
      ? channels.filter((channel) => channel.name.toLowerCase().includes(q))
      : channels
    return list.slice(0, 20)
  }, [channels, query])

  const active = filtered.length === 0 ? 0 : Math.min(index, filtered.length - 1)

  function select(channelId: number) {
    if (!workspace) return
    onClose()
    navigate(`/w/${workspace.id}/c/${channelId}`)
  }

  function handleQuery(value: string) {
    setQuery(value)
    setIndex(0)
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setIndex((i) => Math.min(i + 1, Math.max(filtered.length - 1, 0)))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setIndex((i) => Math.max(i - 1, 0))
    } else if (event.key === "Enter") {
      event.preventDefault()
      const target = filtered[active]
      if (target) select(target.id)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Jump to" description="Type a channel or name, then press Enter.">
      <input
        value={query}
        onChange={(e) => handleQuery(e.target.value)}
        onKeyDown={handleKey}
        placeholder="Find a channel or DM"
        aria-label="Jump to channel"
        autoFocus
        className="h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
      />
      <ul role="listbox" aria-label="Results" className="mt-2 max-h-72 overflow-y-auto">
        {filtered.length === 0 ? (
          <li className="px-2 py-3 text-sm text-muted-foreground">No matches.</li>
        ) : (
          filtered.map((channel, i) => (
            <li key={channel.id}>
              <button
                type="button"
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setIndex(i)}
                onClick={() => select(channel.id)}
                className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm ${
                  i === active ? "bg-muted" : ""
                }`}
              >
                <Hash className="size-3.5 text-muted-foreground" aria-hidden />
                <span className="truncate">
                  {isWorkspaceChannel(channel) ? `# ${channel.name}` : channel.name}
                </span>
              </button>
            </li>
          ))
        )}
      </ul>
    </Modal>
  )
}

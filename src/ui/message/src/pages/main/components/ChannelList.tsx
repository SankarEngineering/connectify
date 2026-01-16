import type { Channel } from "../types";
import { useTheme } from "@/context/ThemeContext";
import Icon from "@/assets/icons";

interface ChannelListProps {
  channels: Channel[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export default function ChannelList({ channels, selectedId, onSelect }: ChannelListProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <div className="px-2 py-3">
      <div className="flex items-center justify-between px-2 mb-1">
        <span className="text-xs font-semibold theme-text-muted uppercase tracking-wide">
          Channels
        </span>
        <button className="theme-text-muted hover:theme-text-primary transition-colors">
          <Icon name="plus" className="w-4 h-4" strokeWidth={2} />
        </button>
      </div>
      <div className="space-y-0.5">
        {channels.map((channel) => (
          <button
            key={channel.id}
            onClick={() => onSelect(channel.id)}
            className={`
              w-full flex items-center gap-2 px-2 py-1.5 rounded-md
              transition-colors duration-150
              ${selectedId === channel.id
                ? isDark ? "bg-slate-700/70 text-white" : "bg-indigo-100 text-indigo-900"
                : isDark ? "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }
            `}
          >
            <Icon
              name={channel.type === "text" ? "hash" : "volume"}
              className="w-5 h-5 flex-shrink-0"
            />
            <span className="truncate text-sm">{channel.name}</span>
            {channel.unread && channel.unread > 0 && (
              <span className="ml-auto bg-indigo-500 text-white text-xs font-medium px-1.5 py-0.5 rounded-full">
                {channel.unread}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

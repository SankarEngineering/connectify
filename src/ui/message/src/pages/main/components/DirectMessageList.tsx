import type { DirectMessage } from "../types";
import { useTheme } from "@/context/ThemeContext";
import Icon from "@/assets/icons";

interface DirectMessageListProps {
  messages: DirectMessage[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const statusColors = {
  online: "bg-emerald-500",
  offline: "bg-slate-500",
  away: "bg-amber-500",
  dnd: "bg-red-500",
};

export default function DirectMessageList({ messages, selectedId, onSelect }: DirectMessageListProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <div className="px-2 py-3">
      <div className="flex items-center justify-between px-2 mb-1">
        <span className="text-xs font-semibold theme-text-muted uppercase tracking-wide">
          Direct Messages
        </span>
        <button className="theme-text-muted hover:theme-text-primary transition-colors">
          <Icon name="plus" className="w-4 h-4" strokeWidth={2} />
        </button>
      </div>
      <div className="space-y-0.5">
        {messages.map((dm) => (
          <button
            key={dm.id}
            onClick={() => onSelect(dm.id)}
            className={`
              w-full flex items-center gap-2 px-2 py-1.5 rounded-md
              transition-colors duration-150
              ${selectedId === dm.id
                ? isDark ? "bg-slate-700/70 text-white" : "bg-indigo-100 text-indigo-900"
                : isDark ? "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }
            `}
          >
            <div className="relative flex-shrink-0">
              {dm.avatar ? (
                <img src={dm.avatar} alt={dm.name} className="w-8 h-8 rounded-full" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-sm font-medium">
                  {dm.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 ${
                isDark ? "border-slate-900" : "border-slate-50"
              } ${statusColors[dm.status]}`} />
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-sm font-medium truncate">{dm.name}</p>
              {dm.lastMessage && (
                <p className="text-xs theme-text-muted truncate">{dm.lastMessage}</p>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

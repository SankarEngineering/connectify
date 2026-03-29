import { type Channel } from '@/services/api';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { HashIcon, SearchIcon, Volume2Icon, VolumeXIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getInitials } from './chat-utils';

interface ChatHeaderProps {
  channel: Channel;
  wsConnected: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenSearch: () => void;
}

export default function ChatHeader({ channel, wsConnected, soundEnabled, onToggleSound, onOpenSearch }: ChatHeaderProps) {
  return (
    <div className="px-4 py-3 border-b border-border/50 bg-background/80 glass">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground" />
          <div className="relative">
            <Avatar className="h-9 w-9">
              <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white font-medium text-sm">
                {channel.type === 'DM' ? getInitials(channel.name) : <HashIcon className="h-4 w-4" />}
              </AvatarFallback>
            </Avatar>
            {channel.type === 'DM' && (
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-400 border-2 border-background" />
            )}
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight leading-tight">{channel.name}</h2>
            <p className="text-[11px] text-muted-foreground/70">
              {channel.type === 'DM' ? 'Direct Message' : `${channel.members.length} members`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <div
            className={cn(
              "h-2 w-2 rounded-full mr-2 transition-colors",
              wsConnected ? "bg-emerald-400" : "bg-red-400 animate-pulse"
            )}
            title={wsConnected ? "Connected" : "Disconnected"}
          />
          <button
            onClick={onOpenSearch}
            className="p-2 rounded-xl transition-colors text-muted-foreground hover:text-foreground hover:bg-muted/50"
            aria-label="Search messages (⌘K)"
            title="Search messages (⌘K)"
          >
            <SearchIcon className="h-4 w-4" />
          </button>
          <button
            onClick={onToggleSound}
            className={cn(
              "p-2 rounded-xl transition-colors",
              soundEnabled
                ? "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                : "text-muted-foreground/50 hover:text-foreground hover:bg-muted/50"
            )}
            aria-label={soundEnabled ? "Mute notifications" : "Unmute notifications"}
            title={soundEnabled ? "Mute notifications" : "Unmute notifications"}
          >
            {soundEnabled ? <Volume2Icon className="h-4 w-4" /> : <VolumeXIcon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}


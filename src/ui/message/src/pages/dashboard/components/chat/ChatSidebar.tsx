import { type Channel, type Workspace, type WorkspaceMember } from '@/services/api';
import { type User } from '@/context/auth';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sidebar, SidebarHeader, SidebarContent, SidebarFooter, SidebarGroup,
  SidebarGroupLabel, SidebarGroupContent, SidebarMenu, SidebarMenuItem,
  SidebarMenuButton, SidebarMenuBadge, SidebarRail,
} from '@/components/ui/sidebar';
import { ChevronDownIcon, MessageSquareIcon, UsersIcon, HashIcon, HomeIcon, SettingsIcon, CheckIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getInitials } from './chat-utils';

interface ChatSidebarProps {
  workspace: Workspace | null;
  allWorkspaces: Workspace[];
  members: WorkspaceMember[];
  recentChats: Channel[];
  selectedChannel: Channel | null;
  user: User | null;
  workspaceId: string | undefined;
  onSelectChannel: (channel: Channel) => void;
  onStartDM: (memberId: number) => void;
  onNavigate: (path: string) => void;
}

export default function ChatSidebar({
  workspace, allWorkspaces, members, recentChats, selectedChannel,
  user, workspaceId, onSelectChannel, onStartDM, onNavigate,
}: ChatSidebarProps) {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground hover:bg-sidebar-accent/50 transition-colors">
                  <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 shadow-sm">
                    {workspace?.name?.charAt(0).toUpperCase() || 'W'}
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold tracking-tight">{workspace?.name}</span>
                    <span className="truncate text-[11px] text-muted-foreground">{members.length} members</span>
                  </div>
                  <ChevronDownIcon className="ml-auto h-4 w-4 text-muted-foreground" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-[--radix-popper-anchor-width] min-w-56 rounded-xl p-1.5" align="start" side="bottom" sideOffset={4}>
                <DropdownMenuLabel className="text-[11px] text-muted-foreground uppercase tracking-wider font-medium px-2">Switch Workspace</DropdownMenuLabel>
                {allWorkspaces.map((ws) => (
                  <DropdownMenuItem key={ws.id} onClick={() => onNavigate(`/workspace/${ws.id}/chat`)} className={cn("cursor-pointer gap-3 rounded-lg", ws.id === workspace?.id && "bg-indigo-500/10")}>
                    <div className="h-6 w-6 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center text-white font-semibold text-xs">
                      {ws.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="truncate text-sm">{ws.name}</span>
                    {ws.id === workspace?.id && <CheckIcon className="h-4 w-4 ml-auto text-indigo-400" />}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onNavigate('/dashboard')} className="cursor-pointer rounded-lg gap-2">
                  <HomeIcon className="h-4 w-4" />All Workspaces
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onNavigate(`/workspace/${workspaceId}`)} className="cursor-pointer rounded-lg gap-2">
                  <SettingsIcon className="h-4 w-4" />Workspace Settings
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="custom-scrollbar">
        {/* Recent Chats */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] uppercase tracking-wider font-medium text-muted-foreground/70">
            <MessageSquareIcon className="h-3 w-3 mr-1.5" />Chats
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {recentChats.length === 0 ? (
                <p className="text-[13px] text-muted-foreground/60 px-3 py-2">No recent chats</p>
              ) : (
                recentChats.map((channel) => (
                  <SidebarMenuItem key={channel.id}>
                    <SidebarMenuButton onClick={() => onSelectChannel(channel)} isActive={selectedChannel?.id === channel.id} tooltip={channel.name} className="transition-colors">
                      <div className="relative">
                        <Avatar className="h-7 w-7 flex-shrink-0">
                          <AvatarFallback className={cn("text-[10px] font-medium", selectedChannel?.id === channel.id ? "bg-indigo-500/20 text-indigo-400" : "bg-muted text-muted-foreground")}>
                            {channel.type === 'DM' ? getInitials(channel.name) : <HashIcon className="h-3 w-3" />}
                          </AvatarFallback>
                        </Avatar>
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="truncate text-[13px] font-medium">{channel.name}</span>
                        {channel.lastMessageContent && <p className="text-[11px] text-muted-foreground/60 truncate leading-tight mt-0.5">{channel.lastMessageContent}</p>}
                      </div>
                    </SidebarMenuButton>
                    {channel.unreadCount > 0 && (
                      <SidebarMenuBadge>
                        <span className="h-[18px] min-w-[18px] px-1 flex items-center justify-center text-[10px] font-semibold bg-indigo-500 text-white rounded-full">{channel.unreadCount}</span>
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                ))
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Members */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] uppercase tracking-wider font-medium text-muted-foreground/70">
            <UsersIcon className="h-3 w-3 mr-1.5" />Members<span className="ml-1 text-muted-foreground/40">{members.length}</span>
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {members.map((member) => (
                <SidebarMenuItem key={member.id}>
                  <SidebarMenuButton onClick={() => onStartDM(member.userId)} disabled={member.userId === user?.id} tooltip={member.userDisplayName} className="transition-colors">
                    <div className="relative">
                      <Avatar className="h-7 w-7 flex-shrink-0">
                        <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-[10px] text-white font-medium">{getInitials(member.userDisplayName)}</AvatarFallback>
                      </Avatar>
                      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-sidebar" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="truncate block text-[13px] font-medium">
                        {member.userDisplayName}
                        {member.userId === user?.id && <span className="text-muted-foreground/50 font-normal"> (you)</span>}
                      </span>
                      <span className="text-[11px] text-muted-foreground/50 capitalize">{member.role.toLowerCase()}</span>
                    </div>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-border/50">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Workspace Settings" className="text-muted-foreground/70 hover:text-foreground transition-colors">
              <button onClick={() => onNavigate(`/workspace/${workspaceId}`)}>
                <SettingsIcon className="h-4 w-4" /><span className="text-[13px]">Settings</span>
              </button>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}


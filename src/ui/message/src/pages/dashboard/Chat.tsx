import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useAuth } from '@/context/auth';
import { chatApi, workspaceApi, attachmentApi, type Channel, type Message, type Workspace, type WorkspaceMember, type MessageStatus, type Attachment, type SearchResultItem } from '@/services/api';
import { websocketService, type MessageStatusUpdate } from '@/services/websocket';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuBadge,
  SidebarTrigger,
  SidebarRail,
  SidebarInset,
} from '@/components/ui/sidebar';
import {
  ChevronDownIcon,
  SendIcon,
  MessageSquareIcon,
  UsersIcon,
  HashIcon,
  HomeIcon,
  SettingsIcon,
  WifiIcon,
  WifiOffIcon,
  ReplyIcon,
  XIcon,
  CheckIcon,
  CheckCheckIcon,
  Volume2Icon,
  VolumeXIcon,
  PaperclipIcon,
  FileIcon,
  PlayIcon,
  SearchIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Pleasant notification sound - soft chime (proper WAV format)
const NOTIFICATION_SOUND_URL = 'data:audio/wav;base64,UklGRl9vT19teleQAHj9XQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhO29teleQAHj9' +
  'UklGRpQFAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YXAFAACAf4B/gH+Af4B/gH+Af4CA' +
  'gYKDhIWGh4iJiouMjY6PkJGSk5SVlpeYmZqbnJ2en6ChoqOkpaanqKmqq6ytrq+wsbKztLW2t7i5uru8' +
  'vb6/wMHCw8TFxsfIycrLzM3Oz9DR0tPU1dbX2Nna29zd3t/g4eLj5OXm5+jp6uvs7e7v8PHy8/T19vf4' +
  '+fr7/P3+/v7+/v7+/v79/fz8+/v6+fn49/b19PPy8fDv7u3s6+rp6Ofm5eTj4uHg397d3Nva2djX1tXU' +
  '09LR0M/OzczLysnIx8bFxMPCwcC/vr28u7q5uLe2tbSzsrGwr66trKuqqainpqWko6KhoJ+enZybmpmY' +
  'l5aVlJOSkZCPjo2Mi4qJiIeGhYSDgoGAgH9+fXx7enl4d3Z1dHNycXBvbm1sa2ppaGdmZWRjYmFgX15d' +
  'XFtaWVhXVlVUU1JRUE9OTUxLSklIR0ZFRENBQEBAPz4+PT08PDs7Ozo6OTk5ODg4Nzc3NzY2NjY2NTU1' +
  'NTU1NTU1NTU1NjY2NjY3Nzc3ODg4OTk5Ojo6Ozs8PD09Pj4/P0BAQUFCQkNDRERFRkZHR0hISUpKS0tM' +
  'TE1OTk9PUFFRU1NUVFVWVldYWFlaWltcXF1eXl9gYGFiYmNkZGVmZmdoaGlqamtsbG1ubm9wcHFycnN0' +
  'dHV2dnd4eHl6ent8fH1+fn+AgIGBgoODhIWFhoeHiImJiouLjI2Njo+PkJGRkpOTlJWVlpeXmJmZmpub' +
  'nJ2dnp+foKChoaKjo6SlpaanqKipqqqqq6ytra6vsLCxsrOztLS1tre3uLm5uru8vL2+vr/AwMHCwsPE' +
  'xcXGx8fIycnKy8vMzc3Oz8/Q0dHS0tPU1NXW1tfY2Nna2tvb3N3d3t/f4OHh4uPj5OXl5ubn6Ojp6err' +
  '7Ozt7u7v8PDx8vLz9PT19vb3+Pj5+vr7/Pz9/v7//wAA';

export default function Chat() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [allWorkspaces, setAllWorkspaces] = useState<Workspace[]>([]);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [recentChats, setRecentChats] = useState<Channel[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [playingVideoId, setPlayingVideoId] = useState<number | null>(null);
  const [zoomedImage, setZoomedImage] = useState<Attachment | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchTotalCount, setSearchTotalCount] = useState(0);
  const [highlightedMessageId, setHighlightedMessageId] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const messageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isWindowFocused = useRef(true);
  const selectedChannelRef = useRef<Channel | null>(null);

  // Keep selectedChannelRef in sync with selectedChannel state
  useEffect(() => {
    selectedChannelRef.current = selectedChannel;
  }, [selectedChannel]);

  // Initialize audio element for notification sound
  useEffect(() => {
    audioRef.current = new Audio(NOTIFICATION_SOUND_URL);
    audioRef.current.volume = 0.5;

    const handleFocus = () => {
      isWindowFocused.current = true;
      // Mark channel as read when window regains focus
      if (selectedChannelRef.current) {
        chatApi.markAsRead(selectedChannelRef.current.id).catch((err) => {
          console.error('Failed to mark channel as read:', err);
        });
      }
    };
    const handleBlur = () => { isWindowFocused.current = false; };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // Play notification sound
  const playNotificationSound = useCallback(() => {
    if (soundEnabled && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {
        // Ignore errors (e.g., user hasn't interacted with page yet)
      });
    }
  }, [soundEnabled]);

  // Keyboard shortcut for search (Cmd+K or Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 100);
      }
      if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
        setSearchQuery('');
        setSearchResults([]);
      }
      if (e.key === 'Escape' && zoomedImage) {
        setZoomedImage(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchOpen, zoomedImage]);

  // Search messages
  const handleSearch = useCallback(async (query: string) => {
    if (!query.trim() || !workspaceId) {
      setSearchResults([]);
      setSearchTotalCount(0);
      return;
    }

    setSearchLoading(true);
    try {
      const response = await chatApi.searchMessages(Number(workspaceId), query);
      setSearchResults(response.results);
      setSearchTotalCount(response.totalCount);
    } catch (error) {
      console.error('Search failed:', error);
      setSearchResults([]);
      setSearchTotalCount(0);
    } finally {
      setSearchLoading(false);
    }
  }, [workspaceId]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.trim()) {
        handleSearch(searchQuery);
      } else {
        setSearchResults([]);
        setSearchTotalCount(0);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, handleSearch]);

  // Navigate to search result
  const handleSearchResultClick = async (result: SearchResultItem) => {
    // Set the message to highlight
    setHighlightedMessageId(result.id);

    // Find or load the channel
    const existingChannel = recentChats.find(c => c.id === result.channelId);
    if (existingChannel) {
      handleSelectChannel(existingChannel);
    } else {
      // Load the channel
      try {
        const channel = await chatApi.getChannel(result.channelId);
        setSelectedChannel(channel);
        setRecentChats(prev => [channel, ...prev]);
      } catch (error) {
        console.error('Failed to load channel:', error);
      }
    }
    // Close search
    setSearchOpen(false);
    setSearchQuery('');
    setSearchResults([]);
  };

  // Scroll to highlighted message and clear highlight after delay
  useEffect(() => {
    if (highlightedMessageId && messages.length > 0) {
      // Wait for messages to render
      setTimeout(() => {
        const messageElement = messageRefs.current.get(highlightedMessageId);
        if (messageElement) {
          messageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);

      // Clear highlight after 3 seconds
      const timer = setTimeout(() => {
        setHighlightedMessageId(null);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [highlightedMessageId, messages]);

  // WebSocket connection
  useEffect(() => {
    const connectWebSocket = async () => {
      try {
        await websocketService.connect();
        setWsConnected(true);
      } catch (error) {
        console.error('Failed to connect WebSocket:', error);
        setWsConnected(false);
      }
    };

    connectWebSocket();

    return () => {
      websocketService.disconnect();
      setWsConnected(false);
    };
  }, []);

  // Subscribe to channel messages when channel is selected
  const handleNewMessage = useCallback((message: Message) => {
    setMessages((prev) => {
      // Avoid duplicates
      if (prev.some((m) => m.id === message.id)) {
        return prev;
      }
      return [...prev, message];
    });

    // Play notification sound for messages from others
    if (message.senderId !== user?.id) {
      // Only play if window is not focused
      if (!isWindowFocused.current) {
        playNotificationSound();
      } else {
        // Window is focused, mark message as read immediately
        chatApi.markMessagesAsRead(message.channelId, [message.id]).catch((err) => {
          console.error('Failed to mark message as read:', err);
        });
      }
    }
  }, [user?.id, playNotificationSound]);

  // Handle message status updates
  const handleMessageStatusUpdate = useCallback((update: MessageStatusUpdate) => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === update.messageId ? { ...msg, status: update.status } : msg
      )
    );
  }, []);

  useEffect(() => {
    if (selectedChannel && wsConnected) {
      websocketService.subscribeToChannel(selectedChannel.id, handleNewMessage);
      websocketService.subscribeToMessageStatus(handleMessageStatusUpdate);

      return () => {
        websocketService.unsubscribeFromChannel(selectedChannel.id);
        websocketService.unsubscribeFromMessageStatus();
      };
    }
  }, [selectedChannel, wsConnected, handleNewMessage, handleMessageStatusUpdate]);

  // Clear state and reload when workspace changes
  useEffect(() => {
    if (workspaceId) {
      // Clear previous workspace's data to prevent cross-workspace access
      setSelectedChannel(null);
      setMessages([]);
      setRecentChats([]);
      setMembers([]);
      setReplyingTo(null);
      setSelectedFiles([]);
      setNewMessage('');

      loadWorkspaceData();
    }
  }, [workspaceId]);

  useEffect(() => {
    if (selectedChannel) {
      loadMessages(selectedChannel.id);
    }
  }, [selectedChannel]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadWorkspaceData = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('Loading workspace data for workspaceId:', workspaceId);
      const [workspaceRes, chatsRes, allWorkspacesRes] = await Promise.all([
        workspaceApi.get(Number(workspaceId)),
        chatApi.getRecentChats(Number(workspaceId)),
        workspaceApi.list(),
      ]);
      console.log('Workspace data loaded:', workspaceRes, chatsRes);
      setWorkspace(workspaceRes.workspace);
      setMembers(workspaceRes.members);
      setRecentChats(chatsRes.channels);
      setAllWorkspaces(allWorkspacesRes.workspaces);
    } catch (err) {
      console.error('Failed to load workspace data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load workspace data');
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (channelId: number) => {
    try {
      const response = await chatApi.getMessages(channelId);
      setMessages(response.messages);
      // Mark as read
      chatApi.markAsRead(channelId);
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  const handleSendMessage = async () => {
    if ((!newMessage.trim() && selectedFiles.length === 0) || !selectedChannel || sendingMessage) return;

    // Generate idempotent key to prevent duplicate messages
    const idempotentKey = crypto.randomUUID();

    try {
      setSendingMessage(true);
      const message = await chatApi.sendMessage(
        selectedChannel.id,
        newMessage.trim() || (selectedFiles.length > 0 ? '📎 Attachment' : ''),
        replyingTo?.id,
        idempotentKey
      );

      // Upload attachments if any
      if (selectedFiles.length > 0) {
        setUploadingFiles(true);
        const uploadedAttachments: Attachment[] = [];
        for (const file of selectedFiles) {
          try {
            const uploaded = await attachmentApi.uploadAttachment(message.id, file);
            uploadedAttachments.push({
              id: uploaded.id,
              url: uploaded.url,
              thumbnailUrl: uploaded.thumbnailUrl,
              fileName: uploaded.fileName,
              mimeType: uploaded.mimeType,
              sizeBytes: uploaded.sizeBytes,
              isImage: uploaded.mimeType.startsWith('image/'),
              isVideo: uploaded.mimeType.startsWith('video/'),
              isAudio: uploaded.mimeType.startsWith('audio/'),
              uploadedAt: new Date().toISOString(),
            });
          } catch (err) {
            console.error('Failed to upload attachment:', err);
          }
        }
        // Update message with attachments
        message.attachments = uploadedAttachments;
        setUploadingFiles(false);
      }

      setMessages([...messages, message]);
      setNewMessage('');
      setReplyingTo(null);
      setSelectedFiles([]);
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setSendingMessage(false);
      setUploadingFiles(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const fileArray = Array.from(files);
      // Limit to 5 files at a time
      setSelectedFiles(prev => [...prev, ...fileArray].slice(0, 5));
    }
    // Reset input so same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const handleStartDM = async (memberId: number) => {
    if (!workspaceId || memberId === user?.id) return;

    // Verify the member belongs to the current workspace
    const isMemberOfWorkspace = members.some(m => m.userId === memberId);
    if (!isMemberOfWorkspace) {
      console.error('Cannot start DM: User is not a member of this workspace');
      return;
    }

    try {
      const channel = await chatApi.getOrCreateDM(Number(workspaceId), memberId);
      // Verify the returned channel belongs to the current workspace
      if (channel.workspaceId !== Number(workspaceId)) {
        console.error('Cannot start DM: Returned channel does not belong to this workspace');
        return;
      }
      setSelectedChannel(channel);
      // Add to recent chats if not already there
      if (!recentChats.find(c => c.id === channel.id)) {
        setRecentChats([channel, ...recentChats]);
      }
    } catch (error) {
      console.error('Failed to create DM:', error);
    }
  };

  // Safely select a channel with workspace validation
  const handleSelectChannel = (channel: Channel) => {
    // Verify the channel belongs to the current workspace
    if (channel.workspaceId !== Number(workspaceId)) {
      console.error('Cannot select channel: Channel does not belong to this workspace');
      return;
    }
    setSelectedChannel(channel);
  };

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const renderMessageStatus = (status: MessageStatus) => {
    switch (status) {
      case 'SENT':
        return <CheckIcon className="h-3 w-3 text-muted-foreground" />;
      case 'DELIVERED':
        return <CheckCheckIcon className="h-3 w-3 text-muted-foreground" />;
      case 'READ':
        return <CheckCheckIcon className="h-3 w-3 text-blue-400" />;
      default:
        return null;
    }
  };

  const truncateText = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-foreground">
        <div className="flex flex-col items-center gap-4 animate-fade-in">
          <div className="h-10 w-10 rounded-xl bg-indigo-500/20 flex items-center justify-center">
            <MessageSquareIcon className="h-5 w-5 text-indigo-400 animate-pulse" />
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="h-3 w-32 skeleton rounded-full" />
            <div className="h-2 w-20 skeleton rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-foreground">
        <div className="text-center animate-fade-in-up max-w-sm mx-auto px-6">
          <div className="h-14 w-14 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto mb-5">
            <XIcon className="h-6 w-6 text-destructive" />
          </div>
          <h3 className="text-base font-semibold mb-2">Something went wrong</h3>
          <p className="text-sm text-muted-foreground mb-6">{error}</p>
          <Button onClick={() => navigate('/dashboard')} variant="outline" size="sm" className="rounded-full px-6">
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton
                    size="lg"
                    className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground hover:bg-sidebar-accent/50 transition-colors"
                  >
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
                <DropdownMenuContent
                  className="w-[--radix-popper-anchor-width] min-w-56 rounded-xl p-1.5"
                  align="start"
                  side="bottom"
                  sideOffset={4}
                >
                  <DropdownMenuLabel className="text-[11px] text-muted-foreground uppercase tracking-wider font-medium px-2">Switch Workspace</DropdownMenuLabel>
                  {allWorkspaces.map((ws) => (
                    <DropdownMenuItem
                      key={ws.id}
                      onClick={() => navigate(`/workspace/${ws.id}/chat`)}
                      className={cn(
                        "cursor-pointer gap-3 rounded-lg",
                        ws.id === workspace?.id && "bg-indigo-500/10"
                      )}
                    >
                      <div className="h-6 w-6 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center text-white font-semibold text-xs">
                        {ws.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="truncate text-sm">{ws.name}</span>
                      {ws.id === workspace?.id && (
                        <CheckIcon className="h-4 w-4 ml-auto text-indigo-400" />
                      )}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/dashboard')} className="cursor-pointer rounded-lg gap-2">
                    <HomeIcon className="h-4 w-4" />
                    All Workspaces
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate(`/workspace/${workspaceId}`)} className="cursor-pointer rounded-lg gap-2">
                    <SettingsIcon className="h-4 w-4" />
                    Workspace Settings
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
              <MessageSquareIcon className="h-3 w-3 mr-1.5" />
              Chats
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {recentChats.length === 0 ? (
                  <p className="text-[13px] text-muted-foreground/60 px-3 py-2">No recent chats</p>
                ) : (
                  recentChats.map((channel) => (
                    <SidebarMenuItem key={channel.id}>
                      <SidebarMenuButton
                        onClick={() => handleSelectChannel(channel)}
                        isActive={selectedChannel?.id === channel.id}
                        tooltip={channel.name}
                        className="transition-colors"
                      >
                        <div className="relative">
                          <Avatar className="h-7 w-7 flex-shrink-0">
                            <AvatarFallback className={cn(
                              "text-[10px] font-medium",
                              selectedChannel?.id === channel.id
                                ? "bg-indigo-500/20 text-indigo-400"
                                : "bg-muted text-muted-foreground"
                            )}>
                              {channel.type === 'DM' ? getInitials(channel.name) : <HashIcon className="h-3 w-3" />}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="truncate text-[13px] font-medium">{channel.name}</span>
                          {channel.lastMessageContent && (
                            <p className="text-[11px] text-muted-foreground/60 truncate leading-tight mt-0.5">{channel.lastMessageContent}</p>
                          )}
                        </div>
                      </SidebarMenuButton>
                      {channel.unreadCount > 0 && (
                        <SidebarMenuBadge>
                          <span className="h-[18px] min-w-[18px] px-1 flex items-center justify-center text-[10px] font-semibold bg-indigo-500 text-white rounded-full">
                            {channel.unreadCount}
                          </span>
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
              <UsersIcon className="h-3 w-3 mr-1.5" />
              Members
              <span className="ml-1 text-muted-foreground/40">{members.length}</span>
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {members.map((member) => (
                  <SidebarMenuItem key={member.id}>
                    <SidebarMenuButton
                      onClick={() => handleStartDM(member.userId)}
                      disabled={member.userId === user?.id}
                      tooltip={member.userDisplayName}
                      className="transition-colors"
                    >
                      <div className="relative">
                        <Avatar className="h-7 w-7 flex-shrink-0">
                          <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-[10px] text-white font-medium">
                            {getInitials(member.userDisplayName)}
                          </AvatarFallback>
                        </Avatar>
                        {/* Online indicator dot */}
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
                <button onClick={() => navigate(`/workspace/${workspaceId}`)}>
                  <SettingsIcon className="h-4 w-4" />
                  <span className="text-[13px]">Settings</span>
                </button>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>

        <SidebarRail />
      </Sidebar>

      <SidebarInset className="flex flex-col">
        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col">
        {selectedChannel ? (
          <>
            {/* Chat Header */}
            <div className="px-4 py-3 border-b border-border/50 bg-background/80 glass">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground" />
                  <div className="relative">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white font-medium text-sm">
                        {selectedChannel.type === 'DM' ? getInitials(selectedChannel.name) : <HashIcon className="h-4 w-4" />}
                      </AvatarFallback>
                    </Avatar>
                    {selectedChannel.type === 'DM' && (
                      <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-400 border-2 border-background" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold tracking-tight leading-tight">{selectedChannel.name}</h2>
                    <p className="text-[11px] text-muted-foreground/70">
                      {selectedChannel.type === 'DM' ? 'Direct Message' : `${selectedChannel.members.length} members`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {/* Connection indicator - minimal dot */}
                  <div
                    className={cn(
                      "h-2 w-2 rounded-full mr-2 transition-colors",
                      wsConnected ? "bg-emerald-400" : "bg-red-400 animate-pulse"
                    )}
                    title={wsConnected ? "Connected" : "Disconnected"}
                  />
                  {/* Search button */}
                  <button
                    onClick={() => {
                      setSearchOpen(true);
                      setTimeout(() => searchInputRef.current?.focus(), 100);
                    }}
                    className="p-2 rounded-xl transition-colors text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    aria-label="Search messages (⌘K)"
                    title="Search messages (⌘K)"
                  >
                    <SearchIcon className="h-4 w-4" />
                  </button>
                  {/* Sound toggle button */}
                  <button
                    onClick={() => setSoundEnabled(!soundEnabled)}
                    className={cn(
                      "p-2 rounded-xl transition-colors",
                      soundEnabled
                        ? "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                        : "text-muted-foreground/50 hover:text-foreground hover:bg-muted/50"
                    )}
                    aria-label={soundEnabled ? "Mute notifications" : "Unmute notifications"}
                    title={soundEnabled ? "Mute notifications" : "Unmute notifications"}
                  >
                    {soundEnabled ? (
                      <Volume2Icon className="h-4 w-4" />
                    ) : (
                      <VolumeXIcon className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-6 space-y-1 custom-scrollbar">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground animate-fade-in-up">
                  <div className="h-16 w-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-5">
                    <MessageSquareIcon className="h-7 w-7 text-muted-foreground/50" />
                  </div>
                  <h3 className="text-base font-medium text-foreground mb-1">No messages yet</h3>
                  <p className="text-sm text-muted-foreground/60">Send a message to start the conversation</p>
                </div>
              ) : (
                messages.map((message, index) => {
                  const isOwn = message.senderId === user?.id;
                  const showAvatar = index === 0 || messages[index - 1].senderId !== message.senderId;
                  const isLastInGroup = index === messages.length - 1 || messages[index + 1]?.senderId !== message.senderId;

                  return (
                    <div
                      key={message.id}
                      ref={(el) => {
                        if (el) {
                          messageRefs.current.set(message.id, el);
                        } else {
                          messageRefs.current.delete(message.id);
                        }
                      }}
                      className={cn(
                        "flex gap-2.5 group transition-all duration-300",
                        isOwn ? "flex-row-reverse" : "",
                        showAvatar ? "mt-4" : "mt-0.5",
                        highlightedMessageId === message.id && "ring-1 ring-indigo-500/50 ring-offset-4 ring-offset-background rounded-2xl bg-indigo-500/5"
                      )}
                    >
                      {/* Avatar - only show for first message in group */}
                      <div className="w-8 flex-shrink-0">
                        {showAvatar && (
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className={cn(
                              "text-[11px] font-medium",
                              isOwn
                                ? "bg-gradient-to-br from-indigo-500 to-indigo-600 text-white"
                                : "bg-muted text-muted-foreground"
                            )}>
                              {getInitials(message.senderName)}
                            </AvatarFallback>
                          </Avatar>
                        )}
                      </div>
                      <div className={cn(
                        "max-w-[65%]",
                        isOwn ? "text-right" : ""
                      )}>
                        {/* Name & time - only show for first in group */}
                        {showAvatar && (
                          <div className={cn(
                            "flex items-center gap-2 mb-1 px-1",
                            isOwn ? "justify-end" : ""
                          )}>
                            {!isOwn && (
                              <span className="text-[12px] font-semibold text-foreground/80">{message.senderName}</span>
                            )}
                            <span className="text-[11px] text-muted-foreground/50">{formatTime(message.sentAt)}</span>
                          </div>
                        )}
                        <div className="relative inline-block">
                          <div className={cn(
                            "px-3.5 py-2 text-[13.5px] leading-relaxed",
                            isOwn
                              ? "bg-indigo-500 text-white"
                              : "bg-muted/80 text-foreground",
                            // Bubble shape
                            isOwn
                              ? (isLastInGroup ? "rounded-2xl rounded-br-md" : "rounded-2xl")
                              : (isLastInGroup ? "rounded-2xl rounded-bl-md" : "rounded-2xl"),
                          )}>
                            {message.replyToContent && (
                              <div className={cn(
                                "text-[11px] border-l-2 pl-2 mb-2 cursor-pointer transition-opacity hover:opacity-100",
                                isOwn
                                  ? "border-white/40 text-white/70"
                                  : "border-indigo-400/50 text-muted-foreground"
                              )}>
                                <span className="text-[10px] uppercase tracking-wider font-medium">Reply</span>
                                <p className="mt-0.5">{truncateText(message.replyToContent, 50)}</p>
                              </div>
                            )}
                            {message.content && message.content !== '📎 Attachment' && (
                              <p className="whitespace-pre-wrap">{message.content}</p>
                            )}
                            {/* Attachments */}
                            {message.attachments && message.attachments.length > 0 && (
                              <div className="mt-1.5 space-y-1.5">
                                {message.attachments.map((attachment) => (
                                  <div key={attachment.id} className="rounded-xl overflow-hidden">
                                    {attachment.isImage ? (
                                      <button
                                        type="button"
                                        onClick={() => setZoomedImage(attachment)}
                                        className="block"
                                        aria-label={`Open ${attachment.fileName}`}
                                      >
                                        <img
                                          src={attachmentApi.getAttachmentUrl(attachment.id)}
                                          alt={attachment.fileName}
                                          className="max-w-xs max-h-48 rounded-lg cursor-pointer hover:brightness-90 transition-all"
                                        />
                                      </button>
                                    ) : attachment.isVideo ? (
                                      playingVideoId === attachment.id ? (
                                        <video
                                          src={attachmentApi.getAttachmentUrl(attachment.id)}
                                          controls
                                          autoPlay
                                          className="max-w-xs max-h-48 rounded-lg"
                                          onEnded={() => setPlayingVideoId(null)}
                                        />
                                      ) : (
                                        <div
                                          className="relative cursor-pointer max-w-xs"
                                          onClick={() => setPlayingVideoId(attachment.id)}
                                        >
                                          {attachment.thumbnailUrl ? (
                                            <img
                                              src={attachmentApi.getThumbnailUrl(attachment.id)}
                                              alt={attachment.fileName}
                                              className="max-w-xs max-h-48 rounded-lg object-cover"
                                            />
                                          ) : (
                                            <div className="w-64 h-36 bg-black/20 rounded-lg flex items-center justify-center">
                                              <FileIcon className="h-10 w-10 text-muted-foreground/50" />
                                            </div>
                                          )}
                                          <div className="absolute inset-0 flex items-center justify-center bg-black/20 hover:bg-black/30 transition-colors rounded-lg">
                                            <div className="h-12 w-12 rounded-full bg-white/90 flex items-center justify-center hover:scale-105 transition-transform shadow-lg">
                                              <PlayIcon className="h-5 w-5 text-slate-900 ml-0.5" fill="currentColor" />
                                            </div>
                                          </div>
                                          <div className="absolute bottom-2 left-2 text-[11px] text-white bg-black/50 px-2 py-0.5 rounded-md backdrop-blur-sm">
                                            {attachment.fileName}
                                          </div>
                                        </div>
                                      )
                                    ) : attachment.isAudio ? (
                                      <div className={cn(
                                        "flex items-center gap-2 p-2 rounded-lg",
                                        isOwn ? "bg-indigo-600/50" : "bg-muted"
                                      )}>
                                        <audio
                                          src={attachmentApi.getAttachmentUrl(attachment.id)}
                                          controls
                                          className="max-w-xs h-8"
                                        />
                                        <span className="text-[11px] opacity-60">{attachment.fileName}</span>
                                      </div>
                                    ) : (
                                      <a
                                        href={attachmentApi.getAttachmentUrl(attachment.id)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={cn(
                                          "flex items-center gap-2.5 p-2.5 rounded-lg transition-colors",
                                          isOwn
                                            ? "bg-indigo-600/30 hover:bg-indigo-600/40"
                                            : "bg-muted hover:bg-muted/80"
                                        )}
                                      >
                                        <div className={cn(
                                          "h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0",
                                          isOwn ? "bg-white/20" : "bg-indigo-500/10"
                                        )}>
                                          <FileIcon className={cn("h-4 w-4", isOwn ? "text-white/80" : "text-indigo-400")} />
                                        </div>
                                        <div className="flex-1 min-w-0 text-left">
                                          <span className="text-[12px] font-medium truncate block">{attachment.fileName}</span>
                                          <span className="text-[10px] opacity-50">{formatFileSize(attachment.sizeBytes)}</span>
                                        </div>
                                      </a>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          {/* Reply button - floating on hover */}
                          <button
                            onClick={() => setReplyingTo(message)}
                            className={cn(
                              "absolute top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all p-1.5 rounded-full bg-background border border-border/50 shadow-sm hover:bg-muted",
                              isOwn ? "-left-8" : "-right-8"
                            )}
                            aria-label={`Reply to ${message.senderName}`}
                            title="Reply"
                          >
                            <ReplyIcon className="h-3 w-3 text-muted-foreground" />
                          </button>
                          {/* Message status indicator for own messages */}
                          {isOwn && message.status && isLastInGroup && (
                            <span className="inline-flex ml-1 mt-0.5">
                              {renderMessageStatus(message.status)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="bg-background/80 glass">
              {/* Reply Preview */}
              {replyingTo && (
                <div className="px-4 pt-3 pb-0 animate-fade-in">
                  <div className="flex items-center gap-3 bg-indigo-500/5 rounded-xl px-3 py-2.5 border-l-[3px] border-indigo-500">
                    <ReplyIcon className="h-3.5 w-3.5 text-indigo-400 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <span className="text-[11px] text-indigo-400 font-semibold">
                        {replyingTo.senderName}
                      </span>
                      <p className="text-[12px] text-muted-foreground truncate leading-tight mt-0.5">
                        {truncateText(replyingTo.content, 100)}
                      </p>
                    </div>
                    <button
                      onClick={() => setReplyingTo(null)}
                      className="p-1 hover:bg-muted rounded-lg transition-colors flex-shrink-0"
                      aria-label="Cancel reply"
                    >
                      <XIcon className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              )}
              {/* Selected Files Preview */}
              {selectedFiles.length > 0 && (
                <div className="px-4 pt-3 pb-0 animate-fade-in">
                  <div className="flex flex-wrap gap-2 bg-muted/30 rounded-xl p-2.5">
                    {selectedFiles.map((file, index) => (
                      <div key={index} className="relative group">
                        {file.type.startsWith('image/') ? (
                          <div className="relative">
                            <img
                              src={URL.createObjectURL(file)}
                              alt={file.name}
                              className="h-16 w-16 object-cover rounded-lg"
                            />
                            <button
                              type="button"
                              onClick={() => removeSelectedFile(index)}
                              className="absolute -top-1.5 -right-1.5 bg-destructive rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                              aria-label={`Remove ${file.name}`}
                            >
                              <XIcon className="h-3 w-3 text-white" />
                            </button>
                          </div>
                        ) : (
                          <div className="relative flex items-center gap-2 bg-muted rounded-lg px-2.5 py-1.5">
                            <FileIcon className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="text-[11px] text-foreground max-w-[100px] truncate">{file.name}</span>
                            <button
                              type="button"
                              onClick={() => removeSelectedFile(index)}
                              className="text-muted-foreground hover:text-destructive transition-colors"
                              aria-label={`Remove ${file.name}`}
                            >
                              <XIcon className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2 p-3"
              >
                {/* Hidden file input */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  multiple
                  accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
                  className="hidden"
                />
                {/* Attachment button */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingFiles}
                  className="p-2 rounded-xl text-muted-foreground/60 hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-50"
                >
                  <PaperclipIcon className="h-[18px] w-[18px]" />
                </button>
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder={replyingTo ? "Type your reply..." : selectedFiles.length > 0 ? "Add a caption..." : "Type a message..."}
                  className="flex-1 h-10 bg-muted/40 border-0 rounded-xl text-[13.5px] text-foreground placeholder:text-muted-foreground/40 focus-visible:ring-1 focus-visible:ring-indigo-500/30 focus-visible:ring-offset-0"
                />
                <button
                  type="submit"
                  disabled={(!newMessage.trim() && selectedFiles.length === 0) || sendingMessage || uploadingFiles}
                  className={cn(
                    "p-2.5 rounded-xl transition-all",
                    (!newMessage.trim() && selectedFiles.length === 0)
                      ? "text-muted-foreground/30"
                      : "bg-indigo-500 text-white hover:bg-indigo-600 shadow-sm"
                  )}
                >
                  {uploadingFiles ? (
                    <div className="h-[18px] w-[18px] border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <SendIcon className="h-[18px] w-[18px]" />
                  )}
                </button>
              </form>
            </div>
          </>
        ) : (
          /* No channel selected */
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground animate-fade-in-up">
            <div className="h-20 w-20 rounded-3xl bg-muted/30 flex items-center justify-center mb-6">
              <MessageSquareIcon className="h-8 w-8 text-muted-foreground/40" />
            </div>
            <h2 className="text-lg font-semibold text-foreground mb-1.5 tracking-tight">Select a conversation</h2>
            <p className="text-sm text-muted-foreground/60 max-w-sm text-center">Choose a chat from the sidebar or start a new conversation with a team member</p>
            <button
              className="mt-6 flex items-center gap-2 px-4 py-2 rounded-full border border-border/50 text-sm text-muted-foreground hover:text-foreground hover:border-border hover:bg-muted/30 transition-all"
              onClick={() => {
                setSearchOpen(true);
                setTimeout(() => searchInputRef.current?.focus(), 100);
              }}
            >
              <SearchIcon className="h-3.5 w-3.5" />
              Search messages
              <kbd className="text-[10px] bg-muted px-1.5 py-0.5 rounded-md font-mono ml-1">⌘K</kbd>
            </button>
          </div>
        )}
      </div>

      {/* Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] animate-fade-in">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => {
              setSearchOpen(false);
              setSearchQuery('');
              setSearchResults([]);
            }}
          />

          {/* Search Panel */}
          <div className="relative w-full max-w-xl mx-4 bg-card border border-border/50 rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border/50">
              <SearchIcon className="h-4 w-4 text-muted-foreground/50 flex-shrink-0" />
              <Input
                ref={searchInputRef}
                type="text"
                placeholder="Search messages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-sm h-8 p-0"
              />
              {searchLoading && (
                <div className="h-4 w-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
              )}
              <kbd className="text-[10px] text-muted-foreground/50 bg-muted px-1.5 py-0.5 rounded font-mono">ESC</kbd>
            </div>

            {/* Search Results */}
            <div className="max-h-[45vh] overflow-y-auto custom-scrollbar">
              {searchQuery.trim() === '' ? (
                <div className="p-10 text-center text-muted-foreground">
                  <div className="h-12 w-12 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                    <SearchIcon className="h-5 w-5 text-muted-foreground/40" />
                  </div>
                  <p className="text-sm">Search messages across this workspace</p>
                </div>
              ) : searchResults.length === 0 && !searchLoading ? (
                <div className="p-10 text-center text-muted-foreground">
                  <p className="text-sm">No results for "<span className="text-foreground font-medium">{searchQuery}</span>"</p>
                </div>
              ) : (
                <div>
                  {searchResults.map((result, i) => (
                    <button
                      key={result.id}
                      onClick={() => handleSearchResultClick(result)}
                      className={cn(
                        "w-full px-4 py-3 text-left hover:bg-muted/30 transition-colors",
                        i > 0 && "border-t border-border/30"
                      )}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Avatar className="h-5 w-5">
                          <AvatarFallback className="text-[9px] bg-muted font-medium">
                            {getInitials(result.senderName)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium text-[12px]">{result.senderName}</span>
                        <span className="text-[11px] text-muted-foreground/50">in</span>
                        <span className="text-[12px] text-indigo-400 font-medium">
                          {result.channelType === 'DM' ? result.channelName : `#${result.channelName}`}
                        </span>
                        <span className="text-[11px] text-muted-foreground/40 ml-auto">
                          {formatTime(result.sentAt)}
                        </span>
                      </div>
                      <p
                        className="text-[12px] text-muted-foreground/70 line-clamp-2 leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: result.highlightedContent }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {searchTotalCount > 0 && (
              <div className="px-4 py-2.5 border-t border-border/30 text-center text-[11px] text-muted-foreground/50">
                {searchTotalCount} result{searchTotalCount !== 1 ? 's' : ''}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Image Zoom Modal */}
      {zoomedImage && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setZoomedImage(null)}
          />
          <div className="relative max-h-[90vh] max-w-[90vw] animate-scale-in">
            <img
              src={attachmentApi.getAttachmentUrl(zoomedImage.id)}
              alt={zoomedImage.fileName}
              className="max-h-[90vh] max-w-[90vw] rounded-xl shadow-2xl"
            />
            <div className="absolute right-3 top-3 flex gap-2">
              <button
                onClick={() => setZoomedImage(null)}
                className="h-8 w-8 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center transition-colors backdrop-blur-sm"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
              <Button asChild variant="secondary" size="sm" className="rounded-full shadow-lg text-xs">
                <a
                  href={attachmentApi.getAttachmentUrl(zoomedImage.id)}
                  download={zoomedImage.fileName}
                >
                  Download
                </a>
              </Button>
            </div>
          </div>
        </div>
      )}
      </SidebarInset>
    </SidebarProvider>
  );
}

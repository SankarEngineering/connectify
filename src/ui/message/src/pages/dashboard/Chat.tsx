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
  ChevronLeftIcon,
  ChevronRightIcon,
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
  ImageIcon,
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [playingVideoId, setPlayingVideoId] = useState<number | null>(null);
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
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchOpen]);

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
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center text-foreground">
        <div>Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center text-foreground">
        <div className="text-center">
          <div className="text-destructive mb-4">Error: {error}</div>
          <Button onClick={() => navigate('/dashboard')} variant="outline">
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 text-foreground">
      {/* Sidebar */}
      <div className={cn(
        "flex flex-col border-r border-border bg-background/70 transition-all duration-300",
        sidebarCollapsed ? "w-16" : "w-72"
      )}>
        {/* Sidebar Header */}
        <div className="p-3 border-b border-border">
          {!sidebarCollapsed ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="w-full justify-between px-3 py-2 h-auto hover:bg-accent"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-indigo-600 flex items-center justify-center text-primary-foreground font-bold flex-shrink-0">
                      {workspace?.name?.charAt(0).toUpperCase() || 'W'}
                    </div>
                    <div className="text-left min-w-0">
                      <div className="font-semibold truncate">{workspace?.name}</div>
                      <div className="text-xs text-muted-foreground">{members.length} members</div>
                    </div>
                  </div>
                  <ChevronDownIcon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64">
                <DropdownMenuLabel className="text-xs text-muted-foreground uppercase">Switch Workspace</DropdownMenuLabel>
                {allWorkspaces.map((ws) => (
                  <DropdownMenuItem
                    key={ws.id}
                    onClick={() => navigate(`/workspace/${ws.id}/chat`)}
                    className={cn(
                      "cursor-pointer",
                      ws.id === workspace?.id && "bg-indigo-600/20"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center text-primary-foreground font-bold text-sm">
                        {ws.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="truncate">{ws.name}</span>
                    </div>
                    {ws.id === workspace?.id && (
                      <CheckIcon className="h-4 w-4 ml-auto text-indigo-400" />
                    )}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/dashboard')} className="cursor-pointer">
                  <HomeIcon className="h-4 w-4 mr-2" />
                  All Workspaces
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate(`/workspace/${workspaceId}`)} className="cursor-pointer">
                  <SettingsIcon className="h-4 w-4 mr-2" />
                  Workspace Settings
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarCollapsed(false)}
              className="w-full h-10 text-muted-foreground hover:text-foreground"
              title={workspace?.name}
            >
              <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center text-primary-foreground font-bold text-sm">
                {workspace?.name?.charAt(0).toUpperCase() || 'W'}
              </div>
            </Button>
          )}
        </div>

        {/* Collapse Toggle */}
        <div className="px-2 py-1 border-b border-border">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="w-full text-muted-foreground hover:text-foreground h-7"
          >
            {sidebarCollapsed ? <ChevronRightIcon className="h-4 w-4" /> : <ChevronLeftIcon className="h-4 w-4" />}
          </Button>
        </div>

        {/* Sidebar Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Recent Chats Section */}
          {!sidebarCollapsed && (
            <div className="p-3">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2">
                <MessageSquareIcon className="h-3 w-3" />
                Recent Chats
              </h3>
              {recentChats.length === 0 ? (
                <p className="text-sm text-muted-foreground px-2">No recent chats</p>
              ) : (
                <div className="space-y-1">
                  {recentChats.map((channel) => (
                    <button
                      key={channel.id}
                      onClick={() => handleSelectChannel(channel)}
                      className={cn(
                        "w-full flex items-center gap-3 p-2 rounded-lg transition-colors text-left",
                        selectedChannel?.id === channel.id
                          ? "bg-indigo-600/20 text-foreground"
                          : "hover:bg-accent text-foreground"
                      )}
                    >
                      <Avatar className="h-8 w-8 flex-shrink-0">
                        <AvatarFallback className="bg-muted text-xs">
                          {channel.type === 'DM' ? getInitials(channel.name) : <HashIcon className="h-4 w-4" />}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium truncate">{channel.name}</span>
                          {channel.unreadCount > 0 && (
                            <Badge variant="default" className="ml-2 h-5 min-w-5 flex items-center justify-center">
                              {channel.unreadCount}
                            </Badge>
                          )}
                        </div>
                        {channel.lastMessageContent && (
                          <p className="text-xs text-muted-foreground truncate">{channel.lastMessageContent}</p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Members Section */}
          {!sidebarCollapsed && (
            <div className="p-3 border-t border-border">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2">
                <UsersIcon className="h-3 w-3" />
                Members ({members.length})
              </h3>
              <div className="space-y-1">
                {members.map((member) => (
                  <button
                    key={member.id}
                    onClick={() => handleStartDM(member.userId)}
                    disabled={member.userId === user?.id}
                    className={cn(
                      "w-full flex items-center gap-3 p-2 rounded-lg transition-colors text-left",
                      member.userId === user?.id
                        ? "opacity-50 cursor-default"
                        : "hover:bg-accent"
                    )}
                  >
                    <div className="relative">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-indigo-600 text-xs text-primary-foreground">
                          {getInitials(member.userDisplayName)}
                        </AvatarFallback>
                      </Avatar>
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm text-foreground truncate block">
                        {member.userDisplayName}
                        {member.userId === user?.id && ' (you)'}
                      </span>
                      <span className="text-xs text-muted-foreground">{member.role}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Collapsed sidebar icons */}
          {sidebarCollapsed && (
            <div className="p-2 space-y-2">
              {recentChats.slice(0, 5).map((channel) => (
                <button
                  key={channel.id}
                  onClick={() => handleSelectChannel(channel)}
                  className={cn(
                    "w-full flex items-center justify-center p-2 rounded-lg transition-colors",
                    selectedChannel?.id === channel.id
                      ? "bg-indigo-600/20"
                      : "hover:bg-accent"
                  )}
                  title={channel.name}
                >
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-muted text-xs">
                      {channel.type === 'DM' ? getInitials(channel.name) : <HashIcon className="h-4 w-4" />}
                    </AvatarFallback>
                  </Avatar>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedChannel ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-border bg-background/60">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-indigo-600 text-primary-foreground">
                      {selectedChannel.type === 'DM' ? getInitials(selectedChannel.name) : <HashIcon className="h-5 w-5" />}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h2 className="font-semibold">{selectedChannel.name}</h2>
                    <p className="text-xs text-muted-foreground">
                      {selectedChannel.type === 'DM' ? 'Direct Message' : `${selectedChannel.members.length} members`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {/* Search button */}
                  <button
                    onClick={() => {
                      setSearchOpen(true);
                      setTimeout(() => searchInputRef.current?.focus(), 100);
                    }}
                    className="p-1.5 rounded-lg transition-colors text-muted-foreground hover:text-foreground hover:bg-muted"
                    aria-label="Search messages (⌘K)"
                    title="Search messages (⌘K)"
                  >
                    <SearchIcon className="h-4 w-4" />
                  </button>
                  {/* Sound toggle button */}
                  <button
                    onClick={() => setSoundEnabled(!soundEnabled)}
                    className={cn(
                      "p-1.5 rounded-lg transition-colors",
                      soundEnabled
                        ? "text-foreground hover:bg-muted"
                        : "text-muted-foreground hover:bg-muted"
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
                  {/* Connection status */}
                  <div className="text-xs">
                    {wsConnected ? (
                      <span className="flex items-center gap-1 text-green-400">
                        <WifiIcon className="h-3 w-3" />
                        Connected
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-red-400">
                        <WifiOffIcon className="h-3 w-3" />
                        Disconnected
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                  <MessageSquareIcon className="h-12 w-12 mb-4" />
                  <p>No messages yet. Start the conversation!</p>
                </div>
              ) : (
                messages.map((message) => (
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
                      "flex gap-3 group transition-all duration-500",
                      message.senderId === user?.id ? "flex-row-reverse" : "",
                      highlightedMessageId === message.id && "ring-2 ring-indigo-500 ring-offset-2 ring-offset-background rounded-lg bg-indigo-500/10"
                    )}
                  >
                    <Avatar className="h-8 w-8 flex-shrink-0">
                      <AvatarFallback className={cn(
                        "text-xs text-primary-foreground",
                        message.senderId === user?.id ? "bg-indigo-600" : "bg-muted"
                      )}>
                        {getInitials(message.senderName)}
                      </AvatarFallback>
                    </Avatar>
                    <div className={cn(
                      "max-w-[70%]",
                      message.senderId === user?.id ? "text-right" : ""
                    )}>
                      <div className={cn(
                        "flex items-center gap-2 mb-1",
                        message.senderId === user?.id ? "justify-end" : ""
                      )}>
                        {message.senderId !== user?.id && (
                          <span className="text-sm font-medium text-foreground">{message.senderName}</span>
                        )}
                        <span className="text-xs text-muted-foreground">{formatTime(message.sentAt)}</span>
                        {/* Reply button - visible on hover */}
                        <button
                          onClick={() => setReplyingTo(message)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-muted rounded"
                          aria-label={`Reply to ${message.senderName}`}
                          title="Reply"
                        >
                          <ReplyIcon className="h-3 w-3 text-muted-foreground" />
                        </button>
                      </div>
                      <div className="relative inline-block">
                        <div className={cn(
                          "rounded-lg px-4 py-2",
                          message.senderId === user?.id
                            ? "bg-indigo-600 text-primary-foreground"
                            : "bg-muted text-foreground"
                        )}>
                          {message.replyToContent && (
                            <div className="text-xs opacity-70 border-l-2 border-current pl-2 mb-2 cursor-pointer hover:opacity-100">
                              <span className="text-[10px] uppercase tracking-wide">Reply to</span>
                              <p>{truncateText(message.replyToContent, 50)}</p>
                            </div>
                          )}
                          {message.content && message.content !== '📎 Attachment' && (
                            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                          )}
                          {/* Attachments */}
                          {message.attachments && message.attachments.length > 0 && (
                            <div className="mt-2 space-y-2">
                              {message.attachments.map((attachment) => (
                                <div key={attachment.id} className="rounded overflow-hidden">
                                  {attachment.isImage ? (
                                    <a href={attachmentApi.getAttachmentUrl(attachment.id)} target="_blank" rel="noopener noreferrer">
                                      <img
                                        src={attachmentApi.getAttachmentUrl(attachment.id)}
                                        alt={attachment.fileName}
                                        className="max-w-xs max-h-48 rounded cursor-pointer hover:opacity-90 transition-opacity"
                                      />
                                    </a>
                                  ) : attachment.isVideo ? (
                                    playingVideoId === attachment.id ? (
                                      <video
                                        src={attachmentApi.getAttachmentUrl(attachment.id)}
                                        controls
                                        autoPlay
                                        className="max-w-xs max-h-48 rounded"
                                        onEnded={() => setPlayingVideoId(null)}
                                      />
                                    ) : (
                                      <div
                                        className="relative cursor-pointer group max-w-xs"
                                        onClick={() => setPlayingVideoId(attachment.id)}
                                      >
                                        {attachment.thumbnailUrl ? (
                                          <img
                                            src={attachmentApi.getThumbnailUrl(attachment.id)}
                                            alt={attachment.fileName}
                                            className="max-w-xs max-h-48 rounded object-cover"
                                          />
                                        ) : (
                                          <div className="w-64 h-36 bg-card rounded flex items-center justify-center">
                                            <FileIcon className="h-12 w-12 text-muted-foreground" />
                                          </div>
                                        )}
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors rounded">
                                          <div className="h-14 w-14 rounded-full bg-white/90 flex items-center justify-center group-hover:scale-110 transition-transform">
                                            <PlayIcon className="h-7 w-7 text-slate-900 ml-1" fill="currentColor" />
                                          </div>
                                        </div>
                                        <div className="absolute bottom-2 left-2 text-xs text-white bg-black/60 px-2 py-1 rounded">
                                          {attachment.fileName}
                                        </div>
                                      </div>
                                    )
                                  ) : attachment.isAudio ? (
                                    <div className="flex items-center gap-2 p-2 bg-card/70 rounded">
                                      <audio
                                        src={attachmentApi.getAttachmentUrl(attachment.id)}
                                        controls
                                        className="max-w-xs h-10"
                                      />
                                      <span className="text-xs opacity-70">{attachment.fileName}</span>
                                    </div>
                                  ) : (
                                    <a
                                      href={attachmentApi.getAttachmentUrl(attachment.id)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-2 p-2 bg-card/70 rounded hover:bg-accent transition-colors"
                                    >
                                      <FileIcon className="h-5 w-5" />
                                      <span className="text-sm truncate">{attachment.fileName}</span>
                                      <span className="text-xs opacity-70">{formatFileSize(attachment.sizeBytes)}</span>
                                    </a>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        {/* Message status indicator for own messages */}
                        {message.senderId === user?.id && message.status && (
                          <span className="absolute -bottom-1 -right-1 bg-background rounded-full p-0.5">
                            {renderMessageStatus(message.status)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="border-t border-border bg-background/60">
              {/* Reply Preview */}
              {replyingTo && (
                <div className="px-4 pt-3 pb-0">
                  <div className="flex items-center justify-between bg-card/70 rounded-t-lg px-3 py-2 border-l-2 border-indigo-500">
                    <div className="flex-1 min-w-0">
                      <span className="text-xs text-indigo-400 font-medium">
                        Replying to {replyingTo.senderName}
                      </span>
                      <p className="text-sm text-muted-foreground truncate">
                        {truncateText(replyingTo.content, 100)}
                      </p>
                    </div>
                    <button
                      onClick={() => setReplyingTo(null)}
                      className="ml-2 p-1 hover:bg-muted rounded transition-colors"
                      aria-label="Cancel reply"
                    >
                      <XIcon className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              )}
              {/* Selected Files Preview */}
              {selectedFiles.length > 0 && (
                <div className="px-4 pt-3 pb-0">
                  <div className="flex flex-wrap gap-2 bg-card/70 rounded-lg p-2">
                    {selectedFiles.map((file, index) => (
                      <div key={index} className="relative group">
                        {file.type.startsWith('image/') ? (
                          <div className="relative">
                            <img
                              src={URL.createObjectURL(file)}
                              alt={file.name}
                              className="h-16 w-16 object-cover rounded"
                            />
                            <button
                              type="button"
                              onClick={() => removeSelectedFile(index)}
                              className="absolute -top-1 -right-1 bg-red-500 rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                              aria-label={`Remove ${file.name}`}
                            >
                              <XIcon className="h-3 w-3 text-white" />
                            </button>
                          </div>
                        ) : (
                          <div className="relative flex items-center gap-2 bg-muted rounded px-2 py-1">
                            <FileIcon className="h-4 w-4 text-muted-foreground" />
                            <span className="text-xs text-foreground max-w-[100px] truncate">{file.name}</span>
                            <button
                              type="button"
                              onClick={() => removeSelectedFile(index)}
                              className="text-muted-foreground hover:text-red-400"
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
                className="flex gap-2 p-4"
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
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingFiles}
                  className="text-muted-foreground hover:text-foreground hover:bg-muted"
                >
                  <PaperclipIcon className="h-4 w-4" />
                </Button>
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder={replyingTo ? "Type your reply..." : selectedFiles.length > 0 ? "Add a caption..." : "Type a message..."}
                  className="flex-1 bg-card border-border text-foreground placeholder:text-muted-foreground"
                />
                <Button
                  type="submit"
                  disabled={(!newMessage.trim() && selectedFiles.length === 0) || sendingMessage || uploadingFiles}
                >
                  {uploadingFiles ? (
                    <span className="animate-spin">⏳</span>
                  ) : (
                    <SendIcon className="h-4 w-4" />
                  )}
                </Button>
              </form>
            </div>
          </>
        ) : (
          /* No channel selected */
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
            <MessageSquareIcon className="h-16 w-16 mb-4" />
            <h2 className="text-xl font-semibold text-foreground mb-2">Select a conversation</h2>
            <p>Choose a chat from the sidebar or start a new conversation with a team member</p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                setSearchOpen(true);
                setTimeout(() => searchInputRef.current?.focus(), 100);
              }}
            >
              <SearchIcon className="h-4 w-4 mr-2" />
              Search messages (⌘K)
            </Button>
          </div>
        )}
      </div>

      {/* Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            onClick={() => {
              setSearchOpen(false);
              setSearchQuery('');
              setSearchResults([]);
            }}
          />

          {/* Search Panel */}
          <div className="relative w-full max-w-2xl mx-4 bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
            {/* Search Input */}
            <div className="flex items-center gap-3 p-4 border-b border-border">
              <SearchIcon className="h-5 w-5 text-muted-foreground flex-shrink-0" />
              <Input
                ref={searchInputRef}
                type="text"
                placeholder="Search messages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-lg"
              />
              {searchLoading && (
                <div className="h-5 w-5 border-2 border-muted-foreground border-t-transparent rounded-full animate-spin" />
              )}
              <button
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className="p-1 rounded hover:bg-muted text-muted-foreground"
              >
                <XIcon className="h-5 w-5" />
              </button>
            </div>

            {/* Search Results */}
            <div className="max-h-[50vh] overflow-y-auto">
              {searchQuery.trim() === '' ? (
                <div className="p-8 text-center text-muted-foreground">
                  <SearchIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Type to search messages across this workspace</p>
                  <p className="text-sm mt-2">Press <kbd className="px-2 py-1 bg-muted rounded text-xs">Esc</kbd> to close</p>
                </div>
              ) : searchResults.length === 0 && !searchLoading ? (
                <div className="p-8 text-center text-muted-foreground">
                  <p>No messages found for "{searchQuery}"</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {searchResults.map((result) => (
                    <button
                      key={result.id}
                      onClick={() => handleSearchResultClick(result)}
                      className="w-full p-4 text-left hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Avatar className="h-6 w-6">
                          <AvatarFallback className="text-xs bg-muted">
                            {getInitials(result.senderName)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium text-sm">{result.senderName}</span>
                        <span className="text-xs text-muted-foreground">in</span>
                        <span className="text-sm text-indigo-400">
                          {result.channelType === 'DM' ? result.channelName : `#${result.channelName}`}
                        </span>
                        <span className="text-xs text-muted-foreground ml-auto">
                          {formatTime(result.sentAt)}
                        </span>
                      </div>
                      <p
                        className="text-sm text-muted-foreground line-clamp-2"
                        dangerouslySetInnerHTML={{ __html: result.highlightedContent }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {searchTotalCount > 0 && (
              <div className="p-3 border-t border-border bg-muted/30 text-center text-sm text-muted-foreground">
                Found {searchTotalCount} message{searchTotalCount !== 1 ? 's' : ''}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

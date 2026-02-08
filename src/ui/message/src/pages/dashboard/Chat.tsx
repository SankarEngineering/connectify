import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useAuth } from '@/context/auth';
import { chatApi, workspaceApi, type Channel, type Message, type Workspace, type WorkspaceMember } from '@/services/api';
import { websocketService } from '@/services/websocket';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  SendIcon,
  MessageSquareIcon,
  UsersIcon,
  HashIcon,
  ArrowLeftIcon,
  WifiIcon,
  WifiOffIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Chat() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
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
  }, []);

  useEffect(() => {
    if (selectedChannel && wsConnected) {
      websocketService.subscribeToChannel(selectedChannel.id, handleNewMessage);

      return () => {
        websocketService.unsubscribeFromChannel(selectedChannel.id);
      };
    }
  }, [selectedChannel, wsConnected, handleNewMessage]);

  useEffect(() => {
    if (workspaceId) {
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
      const [workspaceRes, chatsRes] = await Promise.all([
        workspaceApi.get(Number(workspaceId)),
        chatApi.getRecentChats(Number(workspaceId)),
      ]);
      console.log('Workspace data loaded:', workspaceRes, chatsRes);
      setWorkspace(workspaceRes.workspace);
      setMembers(workspaceRes.members);
      setRecentChats(chatsRes.channels);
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
    if (!newMessage.trim() || !selectedChannel || sendingMessage) return;

    try {
      setSendingMessage(true);
      const message = await chatApi.sendMessage(selectedChannel.id, newMessage.trim());
      setMessages([...messages, message]);
      setNewMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setSendingMessage(false);
    }
  };

  const handleStartDM = async (memberId: number) => {
    if (!workspaceId || memberId === user?.id) return;

    try {
      const channel = await chatApi.getOrCreateDM(Number(workspaceId), memberId);
      setSelectedChannel(channel);
      // Add to recent chats if not already there
      if (!recentChats.find(c => c.id === channel.id)) {
        setRecentChats([channel, ...recentChats]);
      }
    } catch (error) {
      console.error('Failed to create DM:', error);
    }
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-400 mb-4">Error: {error}</div>
          <Button onClick={() => navigate('/dashboard')} variant="outline">
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Sidebar */}
      <div className={cn(
        "flex flex-col border-r border-slate-700 bg-slate-900/50 transition-all duration-300",
        sidebarCollapsed ? "w-16" : "w-72"
      )}>
        {/* Sidebar Header */}
        <div className="p-4 border-b border-slate-700 flex items-center justify-between">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
                <ArrowLeftIcon className="h-4 w-4 text-slate-400" />
              </Button>
              <h2 className="font-semibold text-white truncate">{workspace?.name}</h2>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="text-slate-400 hover:text-white"
          >
            {sidebarCollapsed ? <ChevronRightIcon className="h-4 w-4" /> : <ChevronLeftIcon className="h-4 w-4" />}
          </Button>
        </div>

        {/* Sidebar Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Recent Chats Section */}
          {!sidebarCollapsed && (
            <div className="p-3">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                <MessageSquareIcon className="h-3 w-3" />
                Recent Chats
              </h3>
              {recentChats.length === 0 ? (
                <p className="text-sm text-slate-500 px-2">No recent chats</p>
              ) : (
                <div className="space-y-1">
                  {recentChats.map((channel) => (
                    <button
                      key={channel.id}
                      onClick={() => setSelectedChannel(channel)}
                      className={cn(
                        "w-full flex items-center gap-3 p-2 rounded-lg transition-colors text-left",
                        selectedChannel?.id === channel.id
                          ? "bg-indigo-600/20 text-white"
                          : "hover:bg-slate-800 text-slate-300"
                      )}
                    >
                      <Avatar className="h-8 w-8 flex-shrink-0">
                        <AvatarFallback className="bg-slate-700 text-xs">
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
                          <p className="text-xs text-slate-500 truncate">{channel.lastMessageContent}</p>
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
            <div className="p-3 border-t border-slate-700">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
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
                        : "hover:bg-slate-800"
                    )}
                  >
                    <div className="relative">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-indigo-600 text-xs text-white">
                          {getInitials(member.userDisplayName)}
                        </AvatarFallback>
                      </Avatar>
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm text-slate-300 truncate block">
                        {member.userDisplayName}
                        {member.userId === user?.id && ' (you)'}
                      </span>
                      <span className="text-xs text-slate-500">{member.role}</span>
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
                  onClick={() => setSelectedChannel(channel)}
                  className={cn(
                    "w-full flex items-center justify-center p-2 rounded-lg transition-colors",
                    selectedChannel?.id === channel.id
                      ? "bg-indigo-600/20"
                      : "hover:bg-slate-800"
                  )}
                  title={channel.name}
                >
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-slate-700 text-xs">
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
            <div className="p-4 border-b border-slate-700 bg-slate-900/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-indigo-600 text-white">
                      {selectedChannel.type === 'DM' ? getInitials(selectedChannel.name) : <HashIcon className="h-5 w-5" />}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h2 className="font-semibold text-white">{selectedChannel.name}</h2>
                    <p className="text-xs text-slate-400">
                      {selectedChannel.type === 'DM' ? 'Direct Message' : `${selectedChannel.members.length} members`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs">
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

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-500">
                  <MessageSquareIcon className="h-12 w-12 mb-4" />
                  <p>No messages yet. Start the conversation!</p>
                </div>
              ) : (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "flex gap-3",
                      message.senderId === user?.id ? "flex-row-reverse" : ""
                    )}
                  >
                    <Avatar className="h-8 w-8 flex-shrink-0">
                      <AvatarFallback className={cn(
                        "text-xs text-white",
                        message.senderId === user?.id ? "bg-indigo-600" : "bg-slate-600"
                      )}>
                        {getInitials(message.senderName)}
                      </AvatarFallback>
                    </Avatar>
                    <div className={cn(
                      "max-w-[70%]",
                      message.senderId === user?.id ? "text-right" : ""
                    )}>
                      <div className="flex items-center gap-2 mb-1">
                        {message.senderId !== user?.id && (
                          <span className="text-sm font-medium text-slate-300">{message.senderName}</span>
                        )}
                        <span className="text-xs text-slate-500">{formatTime(message.sentAt)}</span>
                      </div>
                      <div className={cn(
                        "rounded-lg px-4 py-2 inline-block",
                        message.senderId === user?.id
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-700 text-slate-200"
                      )}>
                        {message.replyToContent && (
                          <div className="text-xs opacity-70 border-l-2 border-current pl-2 mb-2">
                            {message.replyToContent}
                          </div>
                        )}
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-slate-700 bg-slate-900/30">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex gap-2"
              >
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
                />
                <Button type="submit" disabled={!newMessage.trim() || sendingMessage}>
                  <SendIcon className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </>
        ) : (
          /* No channel selected */
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
            <MessageSquareIcon className="h-16 w-16 mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">Select a conversation</h2>
            <p>Choose a chat from the sidebar or start a new conversation with a team member</p>
          </div>
        )}
      </div>
    </div>
  );
}


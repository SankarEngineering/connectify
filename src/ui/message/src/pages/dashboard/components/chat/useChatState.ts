import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useAuth } from '@/context/auth';
import { chatApi, workspaceApi, attachmentApi, type Channel, type Message, type Workspace, type WorkspaceMember, type Attachment, type SearchResultItem } from '@/services/api';
import { websocketService, type MessageStatusUpdate } from '@/services/websocket';
import { NOTIFICATION_SOUND_URL } from './chat-utils';

export function useChatState() {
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

  // Keep selectedChannelRef in sync
  useEffect(() => { selectedChannelRef.current = selectedChannel; }, [selectedChannel]);

  // Initialize audio
  useEffect(() => {
    audioRef.current = new Audio(NOTIFICATION_SOUND_URL);
    audioRef.current.volume = 0.5;
    const handleFocus = () => {
      isWindowFocused.current = true;
      if (selectedChannelRef.current) {
        chatApi.markAsRead(selectedChannelRef.current.id).catch((err) => console.error('Failed to mark channel as read:', err));
      }
    };
    const handleBlur = () => { isWindowFocused.current = false; };
    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    return () => { window.removeEventListener('focus', handleFocus); window.removeEventListener('blur', handleBlur); };
  }, []);

  const playNotificationSound = useCallback(() => {
    if (soundEnabled && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
  }, [soundEnabled]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 100);
      }
      if (e.key === 'Escape' && searchOpen) { setSearchOpen(false); setSearchQuery(''); setSearchResults([]); }
      if (e.key === 'Escape' && zoomedImage) { setZoomedImage(null); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchOpen, zoomedImage]);

  // Search
  const handleSearch = useCallback(async (query: string) => {
    if (!query.trim() || !workspaceId) { setSearchResults([]); setSearchTotalCount(0); return; }
    setSearchLoading(true);
    try {
      const response = await chatApi.searchMessages(Number(workspaceId), query);
      setSearchResults(response.results);
      setSearchTotalCount(response.totalCount);
    } catch {
      setSearchResults([]); setSearchTotalCount(0);
    } finally { setSearchLoading(false); }
  }, [workspaceId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.trim()) { handleSearch(searchQuery); } else { setSearchResults([]); setSearchTotalCount(0); }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, handleSearch]);

  const handleSearchResultClick = async (result: SearchResultItem) => {
    setHighlightedMessageId(result.id);
    const existingChannel = recentChats.find(c => c.id === result.channelId);
    if (existingChannel) { handleSelectChannel(existingChannel); }
    else {
      try {
        const channel = await chatApi.getChannel(result.channelId);
        setSelectedChannel(channel);
        setRecentChats(prev => [channel, ...prev]);
      } catch (error) { console.error('Failed to load channel:', error); }
    }
    setSearchOpen(false); setSearchQuery(''); setSearchResults([]);
  };

  // Scroll to highlighted message
  useEffect(() => {
    if (highlightedMessageId && messages.length > 0) {
      setTimeout(() => { messageRefs.current.get(highlightedMessageId)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 100);
      const timer = setTimeout(() => setHighlightedMessageId(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [highlightedMessageId, messages]);

  // WebSocket
  useEffect(() => {
    const connectWebSocket = async () => {
      try { await websocketService.connect(); setWsConnected(true); }
      catch { setWsConnected(false); }
    };
    connectWebSocket();
    return () => { websocketService.disconnect(); setWsConnected(false); };
  }, []);

  const handleNewMessage = useCallback((message: Message) => {
    setMessages((prev) => prev.some((m) => m.id === message.id) ? prev : [...prev, message]);
    if (message.senderId !== user?.id) {
      if (!isWindowFocused.current) { playNotificationSound(); }
      else { chatApi.markMessagesAsRead(message.channelId, [message.id]).catch((err) => console.error('Failed to mark message as read:', err)); }
    }
  }, [user?.id, playNotificationSound]);

  const handleMessageStatusUpdate = useCallback((update: MessageStatusUpdate) => {
    setMessages((prev) => prev.map((msg) => msg.id === update.messageId ? { ...msg, status: update.status } : msg));
  }, []);

  // Clear state and reload when workspace changes
  useEffect(() => {
    if (workspaceId) {
      setSelectedChannel(null); setMessages([]); setRecentChats([]); setMembers([]);
      setReplyingTo(null); setSelectedFiles([]); setNewMessage('');
      loadWorkspaceData();
    }
  }, [workspaceId]);

  useEffect(() => { if (selectedChannel) loadMessages(selectedChannel.id); }, [selectedChannel]);
  useEffect(() => { scrollToBottom(); }, [messages]);

  const scrollToBottom = () => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); };

  const loadWorkspaceData = async () => {
    try {
      setLoading(true); setError(null);
      const [workspaceRes, chatsRes, allWorkspacesRes] = await Promise.all([
        workspaceApi.get(Number(workspaceId)),
        chatApi.getRecentChats(Number(workspaceId)),
        workspaceApi.list(),
      ]);
      setWorkspace(workspaceRes.workspace); setMembers(workspaceRes.members);
      setRecentChats(chatsRes.channels); setAllWorkspaces(allWorkspacesRes.workspaces);
    } catch (err) {
      console.error('Failed to load workspace data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load workspace data');
    } finally { setLoading(false); }
  };

  const loadMessages = async (channelId: number) => {
    try {
      const response = await chatApi.getMessages(channelId);
      setMessages(response.messages);
      chatApi.markAsRead(channelId);
    } catch (error) { console.error('Failed to load messages:', error); }
  };

  const handleSendMessage = async () => {
    if ((!newMessage.trim() && selectedFiles.length === 0) || !selectedChannel || sendingMessage) return;
    const idempotentKey = crypto.randomUUID();
    try {
      setSendingMessage(true);
      const message = await chatApi.sendMessage(
        selectedChannel.id,
        newMessage.trim() || (selectedFiles.length > 0 ? '📎 Attachment' : ''),
        replyingTo?.id, idempotentKey
      );
      if (selectedFiles.length > 0) {
        setUploadingFiles(true);
        const uploadedAttachments: Attachment[] = [];
        for (const file of selectedFiles) {
          try {
            const uploaded = await attachmentApi.uploadAttachment(message.id, file);
            uploadedAttachments.push({
              id: uploaded.id, url: uploaded.url, thumbnailUrl: uploaded.thumbnailUrl,
              fileName: uploaded.fileName, mimeType: uploaded.mimeType, sizeBytes: uploaded.sizeBytes,
              isImage: uploaded.mimeType.startsWith('image/'), isVideo: uploaded.mimeType.startsWith('video/'),
              isAudio: uploaded.mimeType.startsWith('audio/'), uploadedAt: new Date().toISOString(),
            });
          } catch (err) { console.error('Failed to upload attachment:', err); }
        }
        message.attachments = uploadedAttachments;
        setUploadingFiles(false);
      }
      setMessages([...messages, message]); setNewMessage(''); setReplyingTo(null); setSelectedFiles([]);
    } catch (error) { console.error('Failed to send message:', error); }
    finally { setSendingMessage(false); setUploadingFiles(false); }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) { setSelectedFiles(prev => [...prev, ...Array.from(files)].slice(0, 5)); }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeSelectedFile = (index: number) => { setSelectedFiles(prev => prev.filter((_, i) => i !== index)); };

  const handleStartDM = async (memberId: number) => {
    if (!workspaceId || memberId === user?.id) return;
    if (!members.some(m => m.userId === memberId)) { console.error('Cannot start DM: User is not a member of this workspace'); return; }
    try {
      const channel = await chatApi.getOrCreateDM(Number(workspaceId), memberId);
      if (channel.workspaceId !== Number(workspaceId)) { console.error('Cannot start DM: Returned channel does not belong to this workspace'); return; }
      setSelectedChannel(channel);
      if (!recentChats.find(c => c.id === channel.id)) setRecentChats([channel, ...recentChats]);
    } catch (error) { console.error('Failed to create DM:', error); }
  };

  const handleSelectChannel = (channel: Channel) => {
    if (channel.workspaceId !== Number(workspaceId)) { console.error('Cannot select channel: Channel does not belong to this workspace'); return; }
    setSelectedChannel(channel);
  };

  const openSearch = () => {
    setSearchOpen(true);
    setTimeout(() => searchInputRef.current?.focus(), 100);
  };

  return {
    // Route params
    workspaceId, navigate, user,
    // Workspace state
    workspace, allWorkspaces, members,
    // Channel state
    recentChats, selectedChannel, handleSelectChannel,
    // Messages state
    messages, messagesEndRef, messageRefs, highlightedMessageId,
    // Input state
    newMessage, setNewMessage, sendingMessage, replyingTo, setReplyingTo,
    // File state
    selectedFiles, uploadingFiles, fileInputRef, handleFileSelect, removeSelectedFile,
    // Media state
    playingVideoId, setPlayingVideoId, zoomedImage, setZoomedImage,
    // Search state
    searchOpen, setSearchOpen, searchQuery, setSearchQuery, searchResults,
    searchLoading, searchTotalCount, searchInputRef, handleSearchResultClick, openSearch,
    // Connection
    wsConnected,
    // Sound
    soundEnabled, setSoundEnabled,
    // Loading / Error
    loading, error,
    // Actions
    handleSendMessage, handleStartDM,
  };
}

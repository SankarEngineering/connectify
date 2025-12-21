import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/auth-context';
import { useUser } from '@/contexts/user-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

// Mock user data
interface ChatUser {
  id: number;
  name: string;
  email: string;
  avatar?: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount?: number;
  isOnline?: boolean;
}

interface ChatMessage {
  id: number;
  userId: number;
  message: string;
  timestamp: string;
  isOwn: boolean;
}

const DUMMY_USERS: ChatUser[] = [
  { id: 1, name: 'John Doe', email: 'john@example.com', lastMessage: 'Hey, how are you?', lastMessageTime: '2m ago', unreadCount: 2, isOnline: true },
  { id: 2, name: 'Jane Smith', email: 'jane@example.com', lastMessage: 'Thanks for the update!', lastMessageTime: '1h ago', unreadCount: 0, isOnline: false },
  { id: 3, name: 'Bob Johnson', email: 'bob@example.com', lastMessage: 'See you tomorrow', lastMessageTime: '3h ago', unreadCount: 1, isOnline: true },
  { id: 4, name: 'Alice Williams', email: 'alice@example.com', lastMessage: 'Can we schedule a meeting?', lastMessageTime: '5h ago', unreadCount: 0, isOnline: false },
  { id: 5, name: 'Charlie Brown', email: 'charlie@example.com', lastMessage: 'Great work on the project!', lastMessageTime: '1d ago', unreadCount: 0, isOnline: true },
  { id: 6, name: 'David Lee', email: 'david@example.com', lastMessage: 'Let me know when you\'re ready', lastMessageTime: '2d ago', unreadCount: 3, isOnline: true },
  { id: 7, name: 'Emma Wilson', email: 'emma@example.com', lastMessage: 'The report looks good', lastMessageTime: '2d ago', unreadCount: 0, isOnline: false },
  { id: 8, name: 'Frank Miller', email: 'frank@example.com', lastMessage: 'Can you review this?', lastMessageTime: '3d ago', unreadCount: 1, isOnline: true },
  { id: 9, name: 'Grace Taylor', email: 'grace@example.com', lastMessage: 'Thanks for your help!', lastMessageTime: '3d ago', unreadCount: 0, isOnline: false },
  { id: 10, name: 'Henry Davis', email: 'henry@example.com', lastMessage: 'Meeting at 3 PM', lastMessageTime: '4d ago', unreadCount: 0, isOnline: true },
  { id: 11, name: 'Ivy Martinez', email: 'ivy@example.com', lastMessage: 'See you there', lastMessageTime: '4d ago', unreadCount: 2, isOnline: false },
  { id: 12, name: 'Jack Anderson', email: 'jack@example.com', lastMessage: 'Got it, thanks!', lastMessageTime: '5d ago', unreadCount: 0, isOnline: true },
];

// Mock chat messages
const MOCK_CHATS: Record<number, ChatMessage[]> = {
  1: [
    { id: 1, userId: 1, message: 'Hey, how are you doing?', timestamp: '2024-01-20T10:00:00Z', isOwn: false },
    { id: 2, userId: 0, message: 'I\'m doing great, thanks for asking!', timestamp: '2024-01-20T10:02:00Z', isOwn: true },
    { id: 3, userId: 1, message: 'That\'s awesome! Are we still on for the meeting?', timestamp: '2024-01-20T10:05:00Z', isOwn: false },
    { id: 4, userId: 0, message: 'Yes, absolutely! See you at 3 PM.', timestamp: '2024-01-20T10:06:00Z', isOwn: true },
    { id: 5, userId: 1, message: 'Perfect, looking forward to it!', timestamp: '2024-01-20T10:07:00Z', isOwn: false },
  ],
  2: [
    { id: 1, userId: 2, message: 'Thanks for the update on the project!', timestamp: '2024-01-20T09:00:00Z', isOwn: false },
    { id: 2, userId: 0, message: 'You\'re welcome! Let me know if you need anything else.', timestamp: '2024-01-20T09:05:00Z', isOwn: true },
  ],
  3: [
    { id: 1, userId: 3, message: 'See you tomorrow for the presentation', timestamp: '2024-01-20T08:00:00Z', isOwn: false },
    { id: 2, userId: 0, message: 'Sounds good! I\'ll be ready.', timestamp: '2024-01-20T08:01:00Z', isOwn: true },
  ],
  6: [
    { id: 1, userId: 6, message: 'Let me know when you\'re ready', timestamp: '2024-01-18T14:00:00Z', isOwn: false },
    { id: 2, userId: 0, message: 'I\'ll be ready in 10 minutes', timestamp: '2024-01-18T14:05:00Z', isOwn: true },
  ],
  7: [
    { id: 1, userId: 7, message: 'The report looks good', timestamp: '2024-01-18T11:00:00Z', isOwn: false },
    { id: 2, userId: 0, message: 'Great! Thanks for reviewing it', timestamp: '2024-01-18T11:02:00Z', isOwn: true },
  ],
  8: [
    { id: 1, userId: 8, message: 'Can you review this?', timestamp: '2024-01-17T15:00:00Z', isOwn: false },
    { id: 2, userId: 0, message: 'Sure, I\'ll take a look', timestamp: '2024-01-17T15:10:00Z', isOwn: true },
  ],
  9: [
    { id: 1, userId: 9, message: 'Thanks for your help!', timestamp: '2024-01-17T10:00:00Z', isOwn: false },
    { id: 2, userId: 0, message: 'Happy to help!', timestamp: '2024-01-17T10:01:00Z', isOwn: true },
  ],
  10: [
    { id: 1, userId: 10, message: 'Meeting at 3 PM', timestamp: '2024-01-16T12:00:00Z', isOwn: false },
    { id: 2, userId: 0, message: 'Got it, see you there', timestamp: '2024-01-16T12:05:00Z', isOwn: true },
  ],
  11: [
    { id: 1, userId: 11, message: 'See you there', timestamp: '2024-01-16T09:00:00Z', isOwn: false },
    { id: 2, userId: 0, message: 'Perfect!', timestamp: '2024-01-16T09:01:00Z', isOwn: true },
  ],
  12: [
    { id: 1, userId: 12, message: 'Got it, thanks!', timestamp: '2024-01-15T16:00:00Z', isOwn: false },
    { id: 2, userId: 0, message: 'You\'re welcome!', timestamp: '2024-01-15T16:02:00Z', isOwn: true },
  ],
};

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { userData, isLoading } = useUser();
  const { logout } = useAuth();
  const router = useRouter();
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [messageText, setMessageText] = useState('');
  const styles = getStyles(isDark);

  // Get users with recent chats (have lastMessage)
  const usersWithChats = DUMMY_USERS.filter(u => u.lastMessage);
  const hasRecentChats = usersWithChats.length > 0;
  
  // If there are recent chats, select the first one by default
  useEffect(() => {
    if (hasRecentChats && !selectedUserId) {
      setSelectedUserId(usersWithChats[0].id);
    }
  }, [hasRecentChats, selectedUserId]);

  const selectedUser = DUMMY_USERS.find(u => u.id === selectedUserId);
  const chatMessages = selectedUserId ? (MOCK_CHATS[selectedUserId] || []) : [];

  const handleLogout = async () => {
    await logout();
    router.replace('/auth');
  };

  useEffect(() => {
    if (!isLoading && !userData?.orgId) {
      // No organization, redirect to organization creation
      router.replace('/organization');
    }
  }, [isLoading, userData, router]);

  if (isLoading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1DB9A6" />
      </View>
    );
  }

  if (!userData?.orgId) {
    // Will redirect via useEffect
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1DB9A6" />
      </View>
    );
  }

  const handleSendMessage = () => {
    if (!messageText.trim() || !selectedUserId) return;
    // In real implementation, this would send message via API
    setMessageText('');
  };

  const handleStartChat = (userId: number) => {
    setSelectedUserId(userId);
    // In real implementation, this would initialize a conversation
  };

  return (
    <View style={styles.container}>
      {/* Sidebar - Users List */}
      <View style={styles.sidebar}>
        <View style={styles.sidebarHeader}>
          <ThemedText type="subtitle" style={styles.sidebarTitle}>
            {userData.orgName || 'Workspace'}
          </ThemedText>
          <ThemedText style={styles.sidebarSubtitle}>
            {userData.user.firstName} {userData.user.lastName}
          </ThemedText>
        </View>

        <ScrollView style={styles.usersList}>
          {DUMMY_USERS.map((user) => (
            <TouchableOpacity
              key={user.id}
              style={[
                styles.userItem,
                selectedUserId === user.id && styles.userItemSelected,
                { backgroundColor: selectedUserId === user.id ? (isDark ? '#374151' : '#F3F4F6') : 'transparent' },
              ]}
              onPress={() => setSelectedUserId(user.id)}
            >
              <View style={styles.userAvatar}>
                <ThemedText style={styles.userAvatarText}>
                  {user.name.charAt(0).toUpperCase()}
                </ThemedText>
                {user.isOnline && <View style={styles.onlineIndicator} />}
              </View>
              <View style={styles.userInfo}>
                <View style={styles.userNameRow}>
                  <ThemedText style={styles.userName}>{user.name}</ThemedText>
                  {user.unreadCount && user.unreadCount > 0 && (
                    <View style={styles.unreadBadge}>
                      <ThemedText style={styles.unreadText}>{user.unreadCount}</ThemedText>
                    </View>
                  )}
                </View>
                {user.lastMessage && (
                  <ThemedText style={styles.userLastMessage} numberOfLines={1}>
                    {user.lastMessage}
                  </ThemedText>
                )}
                {user.lastMessageTime && (
                  <ThemedText style={styles.userTime}>{user.lastMessageTime}</ThemedText>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.sidebarFooter}>
          <Button
            title="Logout"
            variant="outline"
            onPress={handleLogout}
            style={styles.logoutButton}
          />
        </View>
      </View>

      {/* Main Content - Chat Area or User List */}
      <View style={styles.content}>
        {selectedUser ? (
          <>
            {/* Chat Header */}
            <View style={[styles.chatHeader, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF', borderBottomColor: isDark ? '#374151' : '#E5E7EB' }]}>
              <View style={styles.chatHeaderUser}>
                <View style={styles.chatAvatar}>
                  <ThemedText style={styles.chatAvatarText}>
                    {selectedUser.name.charAt(0).toUpperCase()}
                  </ThemedText>
                  {selectedUser.isOnline && <View style={styles.onlineIndicator} />}
                </View>
                <View>
                  <ThemedText style={styles.chatUserName}>{selectedUser.name}</ThemedText>
                  <ThemedText style={styles.chatUserStatus}>
                    {selectedUser.isOnline ? 'Online' : 'Offline'}
                  </ThemedText>
                </View>
              </View>
            </View>

            {/* Messages */}
            <ScrollView style={styles.messagesContainer} contentContainerStyle={styles.messagesContent}>
              {chatMessages.length > 0 ? (
                chatMessages.map((message) => (
                  <View
                    key={message.id}
                    style={[
                      styles.messageWrapper,
                      message.isOwn ? styles.messageOwn : styles.messageOther,
                    ]}
                  >
                    <View
                      style={[
                        styles.messageBubble,
                        message.isOwn
                          ? { backgroundColor: isDark ? '#1DB9A6' : '#1DB9A6' }
                          : { backgroundColor: isDark ? '#374151' : '#F3F4F6' },
                      ]}
                    >
                      <ThemedText
                        style={[
                          styles.messageText,
                          { color: message.isOwn ? '#FFFFFF' : isDark ? '#F9FAFB' : '#111827' },
                        ]}
                      >
                        {message.message}
                      </ThemedText>
                      <ThemedText
                        style={[
                          styles.messageTime,
                          { color: message.isOwn ? 'rgba(255,255,255,0.7)' : isDark ? '#9CA3AF' : '#6B7280' },
                        ]}
                      >
                        {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </ThemedText>
                    </View>
                  </View>
                ))
              ) : (
                <View style={styles.emptyChatState}>
                  <ThemedText style={styles.emptyChatText}>
                    No messages yet. Start the conversation!
                  </ThemedText>
                </View>
              )}
            </ScrollView>

            {/* Message Input */}
            <View style={[styles.inputContainer, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF', borderTopColor: isDark ? '#374151' : '#E5E7EB' }]}>
              <TextInput
                style={[
                  styles.messageInput,
                  {
                    backgroundColor: isDark ? '#111827' : '#F9FAFB',
                    color: isDark ? '#F9FAFB' : '#111827',
                    borderColor: isDark ? '#374151' : '#E5E7EB',
                  },
                ]}
                placeholder="Type a message..."
                placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                value={messageText}
                onChangeText={setMessageText}
                multiline
              />
              <TouchableOpacity
                style={[
                  styles.sendButton,
                  { backgroundColor: messageText.trim() ? '#1DB9A6' : (isDark ? '#374151' : '#E5E7EB') },
                ]}
                onPress={handleSendMessage}
                disabled={!messageText.trim()}
              >
                <ThemedText style={[styles.sendButtonText, { color: messageText.trim() ? '#FFFFFF' : (isDark ? '#6B7280' : '#9CA3AF') }]}>
                  Send
                </ThemedText>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View style={styles.userListContainer}>
            <View style={[styles.userListHeader, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF', borderBottomColor: isDark ? '#374151' : '#E5E7EB' }]}>
              <ThemedText type="subtitle" style={styles.userListTitle}>
                {hasRecentChats ? 'Start a New Conversation' : 'Select a User to Chat'}
              </ThemedText>
              <ThemedText style={styles.userListSubtitle}>
                {DUMMY_USERS.length} members in {userData.orgName}
              </ThemedText>
            </View>
            <ScrollView style={styles.userListScroll} contentContainerStyle={styles.userListContent}>
              {DUMMY_USERS.map((user) => (
                <TouchableOpacity
                  key={user.id}
                  style={[
                    styles.userListItem,
                    { backgroundColor: isDark ? '#1F2937' : '#FFFFFF', borderBottomColor: isDark ? '#374151' : '#E5E7EB' },
                  ]}
                  onPress={() => handleStartChat(user.id)}
                >
                  <View style={styles.userListAvatar}>
                    <ThemedText style={styles.userListAvatarText}>
                      {user.name.charAt(0).toUpperCase()}
                    </ThemedText>
                    {user.isOnline && <View style={styles.onlineIndicator} />}
                  </View>
                  <View style={styles.userListInfo}>
                    <View style={styles.userListNameRow}>
                      <ThemedText style={styles.userListName}>{user.name}</ThemedText>
                      {user.isOnline && (
                        <View style={styles.onlineBadge}>
                          <ThemedText style={styles.onlineBadgeText}>Online</ThemedText>
                        </View>
                      )}
                    </View>
                    <ThemedText style={styles.userListEmail}>{user.email}</ThemedText>
                  </View>
                  <View style={styles.userListAction}>
                    <ThemedText style={[styles.startChatText, { color: '#1DB9A6' }]}>
                      Chat →
                    </ThemedText>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>
    </View>
  );
}

const getStyles = (isDark: boolean) => {
  const baseStyles = StyleSheet.create({
    container: {
      flex: 1,
      flexDirection: 'row',
      backgroundColor: isDark ? '#111827' : '#F9FAFB',
    },
    sidebar: {
      width: 280,
      backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
      borderRightWidth: 1,
      borderRightColor: isDark ? '#374151' : '#E5E7EB',
      padding: 12,
      justifyContent: 'space-between',
    },
    sidebarHeader: {
      marginBottom: 12,
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#374151' : '#E5E7EB',
    },
    sidebarTitle: {
      color: isDark ? '#F9FAFB' : '#111827',
      marginBottom: 2,
      fontSize: 18,
    },
    sidebarSubtitle: {
      color: isDark ? '#9CA3AF' : '#6B7280',
      fontSize: 12,
    },
    usersList: {
      flex: 1,
    },
    userItem: {
      flexDirection: 'row',
      padding: 8,
      borderRadius: 6,
      marginBottom: 2,
    },
    userItemSelected: {
      // Selected state handled by backgroundColor
    },
    userAvatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: isDark ? '#374151' : '#E5E7EB',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 10,
      position: 'relative',
    },
    userAvatarText: {
      color: isDark ? '#F9FAFB' : '#111827',
      fontSize: 16,
      fontWeight: '600',
    },
    chatAvatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: isDark ? '#374151' : '#E5E7EB',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
      position: 'relative',
    },
    chatAvatarText: {
      color: isDark ? '#F9FAFB' : '#111827',
      fontSize: 16,
      fontWeight: '600',
    },
    onlineIndicator: {
      position: 'absolute',
      bottom: 1,
      right: 1,
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: '#10B981',
      borderWidth: 2,
      borderColor: isDark ? '#1F2937' : '#FFFFFF',
    },
    userInfo: {
      flex: 1,
    },
    userNameRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 2,
    },
    userName: {
      color: isDark ? '#F9FAFB' : '#111827',
      fontSize: 14,
      fontWeight: '500',
    },
    userLastMessage: {
      color: isDark ? '#9CA3AF' : '#6B7280',
      fontSize: 12,
      marginBottom: 1,
    },
    userTime: {
      color: isDark ? '#6B7280' : '#9CA3AF',
      fontSize: 11,
    },
    unreadBadge: {
      backgroundColor: '#1DB9A6',
      borderRadius: 8,
      minWidth: 18,
      height: 18,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 5,
    },
    unreadText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '600',
    },
    sidebarFooter: {
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#374151' : '#E5E7EB',
    },
    logoutButton: {
      width: '100%',
    },
    content: {
      flex: 1,
      flexDirection: 'column',
    },
    chatHeader: {
      padding: 16,
      borderBottomWidth: 1,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    chatHeaderUser: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    chatUserName: {
      color: isDark ? '#F9FAFB' : '#111827',
      fontSize: 16,
      fontWeight: '600',
      marginBottom: 2,
    },
    chatUserStatus: {
      color: isDark ? '#9CA3AF' : '#6B7280',
      fontSize: 13,
    },
    messagesContainer: {
      flex: 1,
    },
    messagesContent: {
      padding: 16,
    },
    messageWrapper: {
      marginBottom: 16,
      flexDirection: 'row',
    },
    messageOwn: {
      justifyContent: 'flex-end',
    },
    messageOther: {
      justifyContent: 'flex-start',
    },
    messageBubble: {
      maxWidth: '75%',
      padding: 12,
      borderRadius: 12,
    },
    messageText: {
      fontSize: 15,
      lineHeight: 20,
      marginBottom: 4,
    },
    messageTime: {
      fontSize: 11,
      alignSelf: 'flex-end',
    },
    inputContainer: {
      padding: 16,
      borderTopWidth: 1,
      flexDirection: 'row',
      alignItems: 'flex-end',
    },
    messageInput: {
      flex: 1,
      minHeight: 44,
      maxHeight: 100,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 22,
      borderWidth: 1,
      fontSize: 15,
      marginRight: 12,
    },
    sendButton: {
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderRadius: 22,
      minWidth: 80,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sendButtonText: {
      fontSize: 15,
      fontWeight: '600',
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    emptyStateText: {
      color: isDark ? '#9CA3AF' : '#6B7280',
      fontSize: 16,
    },
    emptyChatState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 40,
    },
    emptyChatText: {
      color: isDark ? '#9CA3AF' : '#6B7280',
      fontSize: 15,
      textAlign: 'center',
    },
    userListContainer: {
      flex: 1,
      flexDirection: 'column',
    },
    userListHeader: {
      padding: 20,
      borderBottomWidth: 1,
    },
    userListTitle: {
      color: isDark ? '#F9FAFB' : '#111827',
      marginBottom: 4,
    },
    userListSubtitle: {
      color: isDark ? '#9CA3AF' : '#6B7280',
      fontSize: 14,
    },
    userListScroll: {
      flex: 1,
    },
    userListContent: {
      padding: 12,
    },
    userListItem: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 12,
      marginBottom: 8,
      borderRadius: 8,
      borderBottomWidth: 1,
    },
    userListAvatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: isDark ? '#374151' : '#E5E7EB',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
      position: 'relative',
    },
    userListAvatarText: {
      color: isDark ? '#F9FAFB' : '#111827',
      fontSize: 18,
      fontWeight: '600',
    },
    userListInfo: {
      flex: 1,
    },
    userListNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 4,
    },
    userListName: {
      color: isDark ? '#F9FAFB' : '#111827',
      fontSize: 16,
      fontWeight: '500',
      marginRight: 8,
    },
    userListEmail: {
      color: isDark ? '#9CA3AF' : '#6B7280',
      fontSize: 14,
    },
    userListAction: {
      marginLeft: 12,
    },
    startChatText: {
      fontSize: 14,
      fontWeight: '500',
    },
    onlineBadge: {
      backgroundColor: '#10B981',
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 4,
    },
    onlineBadgeText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '600',
    },
  });

  return baseStyles;
};


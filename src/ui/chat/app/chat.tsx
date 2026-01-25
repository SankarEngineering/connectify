import { useAuth } from '@/contexts/auth-context';
import { useUser } from '@/contexts/user-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useDeviceType } from '@/hooks/use-device-type';
import { apiClient, OrganizationUser } from '@/services/api';
import { websocketClient } from '@/services/websocket';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChatHeader } from '@/components/chat/chat-header';
import { ChatSidebar } from '@/components/chat/chat-sidebar';
import { CreateUserModal } from '@/components/chat/create-user-modal';
import { EmptyChatState } from '@/components/chat/empty-chat-state';
import { MessageInput } from '@/components/chat/message-input';
import { MessagesList, MessagesListRef } from '@/components/chat/messages-list';
import { ChatUser } from '@/components/chat/types';
import { UserSelectionModal } from '@/components/chat/user-selection-modal';

export default function ChatScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const deviceType = useDeviceType();
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const searchParams = useLocalSearchParams<{ user?: string }>();
  const [selectedUser, setSelectedUser] = useState<ChatUser | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [messageText, setMessageText] = useState('');
  const [isUserModalVisible, setIsUserModalVisible] = useState(false);
  const [isCreateUserModalVisible, setIsCreateUserModalVisible] = useState(false);
  const [users, setUsers] = useState<OrganizationUser[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [pageSize] = useState(20);
  const isMobile = Platform.OS !== 'web' && deviceType === 'phone';
  const messageInputRef = useRef<TextInput>(null);
  const messagesListRef = useRef<MessagesListRef>(null);

  const { userData, isLoading, hasOrganization } = useUser();

  // Fetch users from API
  const fetchUsers = useCallback(async (page: number = 0) => {
    setIsLoadingUsers(true);
    try {
      const response = await apiClient.getOrganizationUsersList({ page, size: pageSize, userSearchQuery });
      setUsers(response.content || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
    } finally {
      setIsLoadingUsers(false);
    }
  }, [pageSize, userSearchQuery]);

  // Open user selection modal
  const openUserModal = () => {
    setIsUserModalVisible(true);
    if (users.length === 0) {
      fetchUsers(0);
    }
  };

  // Close user modal
  const closeUserModal = () => {
    setIsUserModalVisible(false);
    setUserSearchQuery('');
  };

  // Open create user modal
  const openCreateUserModal = () => {
    setIsCreateUserModalVisible(true);
  };

  // Close create user modal
  const closeCreateUserModal = () => {
    setIsCreateUserModalVisible(false);
  };

  // Handle successful user creation
  const handleUserCreated = () => {
    // Refresh users list after creating a new user
    fetchUsers(0);
  };

  // Handle user selection
  const handleUserSelect = (user: OrganizationUser) => {
    const chatUser: ChatUser = {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
    };
    setSelectedUser(chatUser);
    
    // Update URL with query parameter
    router.setParams({ user: user.id.toString() });
    
    closeUserModal();
  };

  // Send message
  const handleSendMessage = async () => {
    if (!messageText.trim() || !selectedUser || !selectedUser.id || !userData?.user?.id) return;

    const trimmedMessage = messageText.trim();
    const messageId = Date.now(); // Temporary ID
    const clientId = Math.random().toString(36).substring(2) + Date.now().toString(36);
    
    // Create message object for immediate display with 'sending' status
    const newMessage = {
      id: messageId,
      senderId: userData.user.id,
      receiverId: selectedUser.id,
      message: trimmedMessage,
      timestamp: Date.now(),
      isRead: false,
      messageType: 'TEXT',
      status: 'sending' as const,
      clientId: clientId
    };

    // Add message to list immediately for instant feedback
    messagesListRef.current?.addMessage(newMessage);
    setMessageText('');

    try {
      await apiClient.sendMessage({
        message: trimmedMessage,
        userId: selectedUser.id,
        clientId: clientId
      });
      // Update status to 'sent' on success
      messagesListRef.current?.updateMessageStatus(messageId, 'sent');
      if (messageInputRef.current) {
        messageInputRef.current.blur();
      }
    } catch (error) {
      console.error('Error sending message:', error);
      // Update status to 'failed' on error
      messagesListRef.current?.updateMessageStatus(messageId, 'failed');
    }
  };

  // Keyboard shortcut handler (Ctrl+K or Cmd+K)
  useEffect(() => {
    if (Platform.OS === 'web') {
      const handleKeyDown = (e: globalThis.KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
          e.preventDefault();
          openUserModal();
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => {
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/auth');
      return;
    }

    if (!isLoading && userData && !userData.orgId) {
      router.replace('/organization');
    } else {
      websocketClient.connect();
    }
  }, [isLoading, userData, isAuthenticated, router]);

  // Load user from query parameter on mount or when query param changes
  useEffect(() => {
    if (!userData?.user?.id || isLoading || !hasOrganization) return;
    
    const userIdFromQuery = searchParams.user;
    
    if (userIdFromQuery) {
      const userId = parseInt(userIdFromQuery, 10);
      
      // Check if user is already in the users list
      const existingUser = users.find(u => u.id === userId);
      
      if (existingUser) {
        // Only update if it's a different user
        if (!selectedUser || selectedUser.id !== userId) {
          const chatUser: ChatUser = {
            id: existingUser.id,
            firstName: existingUser.firstName,
            lastName: existingUser.lastName,
            email: existingUser.email,
          };
          setSelectedUser(chatUser);
        }
      } else if (users.length === 0) {
        // Fetch users if not loaded yet
        fetchUsers(0);
      }
    } else if (selectedUser && searchParams.user === undefined) {
      // If query param is removed but user is still selected, clear selection
      setSelectedUser(null);
    }
  }, [searchParams.user, userData?.user?.id, isLoading, hasOrganization, users, fetchUsers, selectedUser]);

  if (!isAuthenticated || isLoading) {
    return (
      <SafeAreaView style={[styles.container, styles.centerContent]} edges={['top', 'bottom']}>
        <ActivityIndicator size="large" color="#1DB9A6" />
      </SafeAreaView>
    );
  }

  if (userData && !userData.orgId) {
    return (
      <SafeAreaView style={[styles.container, styles.centerContent]} edges={['top', 'bottom']}>
        <ActivityIndicator size="large" color="#1DB9A6" />
      </SafeAreaView>
    );
  }

  // On mobile, show either sidebar OR chat area (not both)
  // On web/tablet, show both side by side
  const showSidebar = isMobile ? !selectedUser : true;
  const showChatArea = isMobile ? !!selectedUser : true;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.chatContainer}>
        {/* Sidebar - User List */}
        {showSidebar && (
          <ChatSidebar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            isMobile={isMobile}
            userRole={userData?.role}
            onCreateUser={openCreateUserModal}
            onStartChat={openUserModal}
          />
        )}

        {/* Main Chat Area */}
        {showChatArea && (
          <View style={[styles.chatArea, { backgroundColor: isDark ? '#09090b' : '#ffffff' }]}>
            {selectedUser ? (
              <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.keyboardAvoidingView}
                keyboardVerticalOffset={Platform.OS === 'ios' && isMobile ? 0 : 0}
              >
                <ChatHeader
                  user={selectedUser}
                  onBack={isMobile ? () => {
                    setSelectedUser(null);
                    // Remove query parameter when deselecting user
                    router.setParams({ user: undefined });
                  } : undefined}
                  isMobile={isMobile}
                />
                <MessagesList ref={messagesListRef} user={selectedUser} />
                <MessageInput
                  messageText={messageText}
                  onMessageChange={setMessageText}
                  onSend={handleSendMessage}
                  inputRef={messageInputRef}
                  isMobile={isMobile}
                />
              </KeyboardAvoidingView>
            ) : (
              <EmptyChatState onStartChat={openUserModal} />
            )}
          </View>
        )}
      </View>

      {/* User Selection Modal */}
      <UserSelectionModal
        visible={isUserModalVisible}
        onClose={closeUserModal}
        users={users}
        isLoading={isLoadingUsers}
        searchQuery={userSearchQuery}
        onSearchChange={setUserSearchQuery}
        onUserSelect={handleUserSelect}
        isMobile={isMobile}
      />

      {/* Create User Modal - Only for SUPER_ADMIN on web */}
      {Platform.OS === 'web' && userData?.role === 'SUPER_ADMIN' && (
        <CreateUserModal
          visible={isCreateUserModalVisible}
          onClose={closeCreateUserModal}
          onSuccess={handleUserCreated}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  chatArea: {
    flex: 1,
    flexDirection: 'column',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
});

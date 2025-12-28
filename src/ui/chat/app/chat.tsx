import { useAuth } from '@/contexts/auth-context';
import { useUser } from '@/contexts/user-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useDeviceType } from '@/hooks/use-device-type';
import { apiClient, OrganizationUser } from '@/services/api';
import { websocketClient } from '@/services/websocket';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChatSidebar } from '@/components/chat/chat-sidebar';
import { ChatHeader } from '@/components/chat/chat-header';
import { MessageInput } from '@/components/chat/message-input';
import { MessagesList } from '@/components/chat/messages-list';
import { EmptyChatState } from '@/components/chat/empty-chat-state';
import { UserSelectionModal } from '@/components/chat/user-selection-modal';
import { ChatUser } from '@/components/chat/types';

export default function ChatScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const deviceType = useDeviceType();
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [selectedUser, setSelectedUser] = useState<ChatUser | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [messageText, setMessageText] = useState('');
  const [isUserModalVisible, setIsUserModalVisible] = useState(false);
  const [users, setUsers] = useState<OrganizationUser[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [pageSize] = useState(20);
  const isMobile = Platform.OS !== 'web' && deviceType === 'phone';
  const messageInputRef = useRef<TextInput>(null);

  const { userData, isLoading, hasOrganization } = useUser();

  // Fetch users from API
  const fetchUsers = async (page: number = 0) => {
    setIsLoadingUsers(true);
    try {
      const response = await apiClient.getOrganizationUsersList({ page, size: pageSize,userSearchQuery });
      setUsers(response.content || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
    } finally {
      setIsLoadingUsers(false);
    }
  };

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

  // Handle user selection
  const handleUserSelect = (user: OrganizationUser) => {
    const chatUser: ChatUser = {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
    };
    setSelectedUser(chatUser);
    closeUserModal();
  };

  // Send message
  const handleSendMessage = async () => {
    if (!messageText.trim() || !selectedUser || !selectedUser.id) return;

    try {
      await apiClient.sendMessage({
        message: messageText.trim(),
        userId: selectedUser.id,
      });
      setMessageText('');
      if (messageInputRef.current) {
        messageInputRef.current.blur();
      }
    } catch (error) {
      console.error('Error sending message:', error);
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
          />
        )}

        {/* Main Chat Area */}
        {showChatArea && (
          <View style={[styles.chatArea, { backgroundColor: isDark ? '#09090b' : '#ffffff' }]}>
            {selectedUser ? (
              <>
                <ChatHeader
                  user={selectedUser}
                  onBack={isMobile ? () => setSelectedUser(null) : undefined}
                  isMobile={isMobile}
                />
                <MessagesList user={selectedUser} />
                <MessageInput
                  messageText={messageText}
                  onMessageChange={setMessageText}
                  onSend={handleSendMessage}
                  inputRef={messageInputRef}
                  isMobile={isMobile}
                />
              </>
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
});

import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/contexts/auth-context';
import { useUser } from '@/contexts/user-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useDeviceType } from '@/hooks/use-device-type';
import { apiClient, OrganizationUser } from '@/services/api';
import { websocketClient } from '@/services/websocket';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

// Chat user interface
interface ChatUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  avatar?: string;
}

export default function ChatScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const deviceType = useDeviceType();
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selectedUser, setSelectedUser] = useState<ChatUser | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [messageText, setMessageText] = useState('');
  const [isUserModalVisible, setIsUserModalVisible] = useState(false);
  const [users, setUsers] = useState<OrganizationUser[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(20);
  const isMobile = Platform.OS !== 'web' && deviceType === 'phone';
  const styles = getStyles(isDark, deviceType, insets, isMobile);
  const messageInputRef = useRef<TextInput>(null);

  const { userData, isLoading, hasOrganization } = useUser();

  // Fetch users from API
  const fetchUsers = async (page: number = 0) => {
    setIsLoadingUsers(true);
    try {
      const response = await apiClient.getOrganizationUsersList({ page, size: pageSize });
      // Extract users from paginated response
      setUsers(response.content || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]); // Ensure users is always an array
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
    // Map OrganizationUser to ChatUser
    const chatUser: ChatUser = {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
    };
    setSelectedUser(chatUser);
    closeUserModal();
    // On mobile, this will automatically show the chat area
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

  // Filter users by search query
  const filteredUsers = users.filter(user => {
    const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
    const email = user.email.toLowerCase();
    const query = userSearchQuery.toLowerCase();
    return fullName.includes(query) || email.includes(query);
  });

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
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]} edges={['top', 'bottom']}>
        <ActivityIndicator size="large" color="#1DB9A6" />
      </SafeAreaView>
    );
  }

  if (userData && !userData.orgId) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]} edges={['top', 'bottom']}>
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
          <View style={[styles.sidebar, { backgroundColor: isDark ? '#18181b' : '#fafafa' }]}>
            {/* Header */}
            <View style={styles.sidebarHeader}>
              <ThemedText style={styles.sidebarTitle}>Messages</ThemedText>
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => router.replace('/chat')}
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
              >
                <Ionicons name="settings-outline" size={20} color={isDark ? '#a1a1aa' : '#71717a'} />
              </TouchableOpacity>
            </View>

            {/* Search */}
            <View style={styles.searchContainer}>
              <Ionicons name="search-outline" size={16} color={isDark ? '#a1a1aa' : '#71717a'} style={styles.searchIcon} />
              <TextInput
                style={[styles.searchInput, { color: isDark ? '#fafafa' : '#09090b' }]}
                placeholder="Search conversations..."
                placeholderTextColor={isDark ? '#71717a' : '#a1a1aa'}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            {/* User List - Empty for now since we're using modal */}
            <ScrollView style={styles.usersList} showsVerticalScrollIndicator={false}>
              {/* Empty state - users will be selected via modal */}
            </ScrollView>
          </View>
        )}

        {/* Main Chat Area */}
        {showChatArea && (
          <View style={[styles.chatArea, { backgroundColor: isDark ? '#09090b' : '#ffffff' }]}>
            {selectedUser ? (
              <>
                {/* Chat Header */}
                <View style={[styles.chatHeader, { backgroundColor: isDark ? '#18181b' : '#ffffff' }]}>
                  {isMobile && (
                    <TouchableOpacity
                      style={styles.backButton}
                      onPress={() => setSelectedUser(null)}
                      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                    >
                      <Ionicons name="arrow-back" size={20} color={isDark ? '#fafafa' : '#09090b'} />
                    </TouchableOpacity>
                  )}
                  <View style={styles.chatHeaderUser}>
                    <View style={styles.chatAvatar}>
                      <ThemedText style={styles.chatAvatarText}>
                        {selectedUser.firstName.charAt(0)}{selectedUser.lastName.charAt(0)}
                      </ThemedText>
                    </View>
                    <View style={styles.chatHeaderInfo}>
                      <ThemedText style={styles.chatUserName}>
                        {selectedUser.firstName} {selectedUser.lastName}
                      </ThemedText>
                      <ThemedText style={styles.chatUserStatus}>
                        {selectedUser.email}
                      </ThemedText>
                    </View>
                  </View>
                </View>

                {/* Messages Area - Empty State for now */}
                <View style={styles.messagesContainer}>
                  <View style={styles.emptyChatState}>
                    <ThemedText style={styles.emptyChatText}>
                      Start a conversation with {selectedUser.firstName}
                    </ThemedText>
                  </View>
                </View>

                {/* Message Input */}
                <View style={[styles.inputContainer, { backgroundColor: isDark ? '#18181b' : '#ffffff' }]}>
                  <View style={[styles.messageInputWrapper, { backgroundColor: isDark ? '#27272a' : '#f4f4f5' }]}>
                    <TextInput
                      ref={messageInputRef}
                      style={[styles.messageInput, { color: isDark ? '#fafafa' : '#09090b' }]}
                      placeholder="Type a message..."
                      placeholderTextColor={isDark ? '#71717a' : '#a1a1aa'}
                      multiline
                      value={messageText}
                      onChangeText={setMessageText}
                      onSubmitEditing={handleSendMessage}
                    />
                  </View>
                  <TouchableOpacity style={styles.sendButton} onPress={handleSendMessage}>
                    <Ionicons name="send" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="chatbubbles-outline" size={64} color={isDark ? '#71717a' : '#a1a1aa'} />
                <ThemedText style={styles.emptyStateText}>Select a conversation to start chatting</ThemedText>
                <TouchableOpacity onPress={openUserModal} style={styles.startChatLink}>
                  <ThemedText style={[styles.startChatLinkText, { color: '#1DB9A6' }]}>
                    Start to chat
                  </ThemedText>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </View>

      {/* User Selection Modal */}
      <Modal
        visible={isUserModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closeUserModal}
      >
        <Pressable style={styles.modalOverlay} onPress={closeUserModal}>
          <Pressable style={[styles.modalContent, { backgroundColor: isDark ? '#18181b' : '#ffffff' }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <ThemedText style={styles.modalTitle}>Select a user to chat</ThemedText>
              <TouchableOpacity onPress={closeUserModal} style={styles.modalCloseButton}>
                <Ionicons name="close" size={24} color={isDark ? '#fafafa' : '#09090b'} />
              </TouchableOpacity>
            </View>

            {/* Search in Modal */}
            <View style={[styles.modalSearchContainer, { backgroundColor: isDark ? '#27272a' : '#f4f4f5' }]}>
              <Ionicons name="search-outline" size={16} color={isDark ? '#a1a1aa' : '#71717a'} style={styles.searchIcon} />
              <TextInput
                style={[styles.modalSearchInput, { color: isDark ? '#fafafa' : '#09090b' }]}
                placeholder="Search users..."
                placeholderTextColor={isDark ? '#71717a' : '#a1a1aa'}
                value={userSearchQuery}
                onChangeText={setUserSearchQuery}
                autoFocus={Platform.OS === 'web'}
              />
            </View>

            {/* Users List */}
            {isLoadingUsers ? (
              <View style={styles.modalLoadingContainer}>
                <ActivityIndicator size="large" color="#1DB9A6" />
              </View>
            ) : (
              <ScrollView style={styles.modalUsersList} showsVerticalScrollIndicator={false}>
                {filteredUsers.length === 0 ? (
                  <View style={styles.modalEmptyState}>
                    <ThemedText style={styles.modalEmptyText}>
                      {userSearchQuery ? 'No users found' : 'No users available'}
                    </ThemedText>
                  </View>
                ) : (
                  filteredUsers.map((user) => (
                    <TouchableOpacity
                      key={user.id}
                      style={[
                        styles.modalUserItem,
                        { backgroundColor: isDark ? 'transparent' : 'transparent' },
                      ]}
                      onPress={() => handleUserSelect(user)}
                    >
                      <View style={[styles.modalUserAvatar, { backgroundColor: isDark ? '#27272a' : '#e4e4e7' }]}>
                        <ThemedText style={styles.modalUserAvatarText}>
                          {user.firstName.charAt(0)}{user.lastName.charAt(0)}
                        </ThemedText>
                      </View>
                      <View style={styles.modalUserInfo}>
                        <ThemedText style={styles.modalUserName}>
                          {user.firstName} {user.lastName}
                        </ThemedText>
                        <ThemedText style={styles.modalUserEmail}>
                          {user.email}
                        </ThemedText>
                      </View>
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const getStyles = (isDark: boolean, deviceType: 'phone' | 'tablet', insets: { top: number; bottom: number; left: number; right: number }, isMobile: boolean) => {
  const isWeb = Platform.OS === 'web';
  const webFontScale = isWeb ? 0.9 : 1;
  const compactPadding = 4;
  const compactMargin = 4;
  const avatarSize = 40;

  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#09090b' : '#ffffff',
    },
    chatContainer: {
      flex: 1,
      flexDirection: 'row',
    },
    sidebar: {
      width: isMobile ? '100%' : 280,
      flexDirection: 'column',
    },
    sidebarHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: compactPadding * 3,
      paddingTop: isMobile ? compactPadding * 3 : compactPadding * 3 + insets.top,
      paddingBottom: compactPadding * 2,
    },
    sidebarTitle: {
      fontSize: Math.round(18 * webFontScale),
      fontWeight: '600',
      color: isDark ? '#fafafa' : '#09090b',
    },
    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginHorizontal: compactPadding * 3,
      marginBottom: compactPadding * 2,
      paddingHorizontal: compactPadding * 3,
      paddingVertical: compactPadding * 2,
      borderRadius: 8,
      backgroundColor: isDark ? '#27272a' : '#f4f4f5',
    },
    searchIcon: {
      marginRight: compactPadding * 2,
    },
    searchInput: {
      flex: 1,
      fontSize: Math.round(14 * webFontScale),
    },
    usersList: {
      flex: 1,
    },
    chatArea: {
      flex: 1,
      flexDirection: 'column',
    },
    chatHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: compactPadding * 3,
      paddingTop: isMobile ? compactPadding * 3 : compactPadding * 3 + insets.top,
      paddingBottom: compactPadding * 2,
    },
    backButton: {
      padding: compactPadding * 2,
      marginRight: compactPadding * 2,
    },
    chatHeaderUser: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    chatAvatar: {
      width: avatarSize,
      height: avatarSize,
      borderRadius: avatarSize / 2,
      backgroundColor: isDark ? '#27272a' : '#e4e4e7',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: compactPadding * 3,
      position: 'relative',
    },
    chatAvatarText: {
      color: isDark ? '#fafafa' : '#09090b',
      fontSize: Math.round(14 * webFontScale),
      fontWeight: '600',
    },
    chatHeaderInfo: {
      flex: 1,
    },
    chatUserName: {
      fontSize: Math.round(16 * webFontScale),
      fontWeight: '600',
      color: isDark ? '#fafafa' : '#09090b',
      marginBottom: 2,
    },
    chatUserStatus: {
      fontSize: Math.round(12 * webFontScale),
      color: isDark ? '#a1a1aa' : '#71717a',
    },
    messagesContainer: {
      flex: 1,
    },
    emptyChatState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: compactPadding * 10,
    },
    emptyChatText: {
      fontSize: Math.round(14 * webFontScale),
      color: isDark ? '#a1a1aa' : '#71717a',
      textAlign: 'center',
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      padding: compactPadding * 3,
      paddingBottom: isMobile ? compactPadding * 3 : compactPadding * 3 + insets.bottom,
    },
    messageInputWrapper: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: 20,
      paddingHorizontal: compactPadding * 4,
      paddingVertical: compactPadding * 2,
      minHeight: 40,
      maxHeight: 100,
      marginRight: compactPadding * 2,
    },
    messageInput: {
      flex: 1,
      fontSize: Math.round(14 * webFontScale),
      maxHeight: 80,
    },
    sendButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: '#1DB9A6',
      justifyContent: 'center',
      alignItems: 'center',
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: compactPadding * 10,
    },
    emptyStateText: {
      fontSize: Math.round(16 * webFontScale),
      color: isDark ? '#a1a1aa' : '#71717a',
      marginTop: compactPadding * 4,
      textAlign: 'center',
    },
    startChatLink: {
      marginTop: compactPadding * 4,
    },
    startChatLinkText: {
      fontSize: Math.round(16 * webFontScale),
      fontWeight: '600',
      textDecorationLine: 'underline',
    },
    iconButton: {
      padding: compactPadding,
      borderRadius: 4,
    },
    // Modal styles
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      width: isMobile ? '90%' : 500,
      maxHeight: '80%',
      borderRadius: 12,
      padding: compactPadding * 4,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 4,
      elevation: 5,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: compactPadding * 4,
    },
    modalTitle: {
      fontSize: Math.round(20 * webFontScale),
      fontWeight: '600',
      color: isDark ? '#fafafa' : '#09090b',
    },
    modalCloseButton: {
      padding: compactPadding * 2,
    },
    modalSearchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: compactPadding * 3,
      paddingVertical: compactPadding * 2,
      borderRadius: 8,
      marginBottom: compactPadding * 3,
    },
    modalSearchInput: {
      flex: 1,
      fontSize: Math.round(14 * webFontScale),
    },
    modalUsersList: {
      maxHeight: 400,
    },
    modalLoadingContainer: {
      padding: compactPadding * 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalEmptyState: {
      padding: compactPadding * 10,
      alignItems: 'center',
    },
    modalEmptyText: {
      fontSize: Math.round(14 * webFontScale),
      color: isDark ? '#a1a1aa' : '#71717a',
    },
    modalUserItem: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: compactPadding * 3,
      borderRadius: 8,
      marginBottom: compactPadding * 2,
    },
    modalUserAvatar: {
      width: avatarSize,
      height: avatarSize,
      borderRadius: avatarSize / 2,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: compactPadding * 3,
    },
    modalUserAvatarText: {
      color: isDark ? '#fafafa' : '#09090b',
      fontSize: Math.round(14 * webFontScale),
      fontWeight: '600',
    },
    modalUserInfo: {
      flex: 1,
    },
    modalUserName: {
      fontSize: Math.round(14 * webFontScale),
      fontWeight: '500',
      color: isDark ? '#fafafa' : '#09090b',
      marginBottom: 2,
    },
    modalUserEmail: {
      fontSize: Math.round(12 * webFontScale),
      color: isDark ? '#a1a1aa' : '#71717a',
    },
  });
};

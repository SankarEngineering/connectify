import { ThemedText } from '@/components/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { OrganizationUser } from '@/services/api';
import { ChatUser } from './types';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

interface UserSelectionModalProps {
  visible: boolean;
  onClose: () => void;
  users: OrganizationUser[];
  isLoading: boolean;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onUserSelect: (user: OrganizationUser) => void;
  isMobile: boolean;
}

export function UserSelectionModal({
  visible,
  onClose,
  users,
  isLoading,
  searchQuery,
  onSearchChange,
  onUserSelect,
  isMobile,
}: UserSelectionModalProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const styles = getStyles(isDark, isMobile);

  // Filter users by search query
  const filteredUsers = users.filter(user => {
    const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
    const email = user.email.toLowerCase();
    const query = searchQuery.toLowerCase();
    return fullName.includes(query) || email.includes(query);
  });

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={[styles.modalContent, { backgroundColor: isDark ? '#18181b' : '#ffffff' }]} onPress={(e) => e.stopPropagation()}>
          <View style={styles.modalHeader}>
            <ThemedText style={styles.modalTitle}>Select a user to chat</ThemedText>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseButton}>
              <Ionicons name="close" size={24} color={isDark ? '#fafafa' : '#09090b'} />
            </TouchableOpacity>
          </View>

          {/* Search in Modal */}
          <View style={[styles.modalSearchContainer, { backgroundColor: isDark ? '#27272a' : '#f4f4f5' }]}>
            <Ionicons name="search-outline" size={16} color={isDark ? '#a1a1aa' : '#71717a'} style={styles.searchIcon} />
            <TextInput
              style={[
                styles.modalSearchInput,
                { color: isDark ? '#fafafa' : '#09090b' },
                Platform.OS === 'web' && ({ outlineWidth: 0, outlineStyle: 'none' } as any),
              ]}
              placeholder="Search users..."
              placeholderTextColor={isDark ? '#71717a' : '#a1a1aa'}
              value={searchQuery}
              onChangeText={onSearchChange}
              autoFocus={Platform.OS === 'web'}
            />
          </View>

          {/* Users List */}
          {isLoading ? (
            <View style={styles.modalLoadingContainer}>
              <ActivityIndicator size="large" color="#1DB9A6" />
            </View>
          ) : (
            <ScrollView style={styles.modalUsersList} showsVerticalScrollIndicator={false}>
              {filteredUsers.length === 0 ? (
                <View style={styles.modalEmptyState}>
                  <ThemedText style={styles.modalEmptyText}>
                    {searchQuery ? 'No users found' : 'No users available'}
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
                    onPress={() => onUserSelect(user)}
                  >
                    <View style={[styles.modalUserAvatar, { backgroundColor: isDark ? '#27272a' : '#e4e4e7' }]}>
                      <ThemedText style={styles.modalUserAvatarText}>
                        {user.firstName.charAt(0)}{user.lastName.charAt(0)}
                      </ThemedText>
                      {user.isOnline && <View style={[styles.onlineIndicator, { borderColor: isDark ? '#18181b' : '#fafafa' }]} />}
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
  );
}

const getStyles = (isDark: boolean, isMobile: boolean) => {
  const isWeb = Platform.OS === 'web';
  const webFontScale = isWeb ? 0.9 : 1;
  const compactPadding = 4;
  const avatarSize = 40;

  return StyleSheet.create({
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
    searchIcon: {
      marginRight: compactPadding * 2,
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
      position: 'relative',
    },
    onlineIndicator: {
      position: 'absolute',
      bottom: 0,
      right: 0,
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: '#10B981',
      borderWidth: 1.5,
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


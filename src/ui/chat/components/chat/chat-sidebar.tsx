import { ThemedText } from '@/components/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ChatSidebarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  isMobile: boolean;
  userRole?: 'SUPER_ADMIN' | 'ADMIN' | 'MEMBER';
  onCreateUser?: () => void;
  onStartChat?: () => void;
}

export function ChatSidebar({ searchQuery, onSearchChange, isMobile, userRole, onCreateUser, onStartChat }: ChatSidebarProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = getStyles(isDark, isMobile, insets);
  const isWeb = Platform.OS === 'web';
  const isSuperAdmin = userRole === 'SUPER_ADMIN';

  return (
    <View style={[styles.sidebar, { backgroundColor: isDark ? '#18181b' : '#fafafa' }]}>
      {/* Header */}
      <View style={styles.sidebarHeader}>
        <ThemedText style={styles.sidebarTitle}>Messages</ThemedText>
        <View style={styles.headerActions}>
          {isWeb && isSuperAdmin && onCreateUser && (
            <TouchableOpacity
              style={styles.iconButton}
              onPress={onCreateUser}
              hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
            >
              <Ionicons name="person-add-outline" size={20} color={isDark ? '#a1a1aa' : '#71717a'} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => router.replace('/chat')}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          >
            <Ionicons name="settings-outline" size={20} color={isDark ? '#a1a1aa' : '#71717a'} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={16} color={isDark ? '#a1a1aa' : '#71717a'} style={styles.searchIcon} />
        <TextInput
          style={[
            styles.searchInput,
            { color: isDark ? '#fafafa' : '#09090b' },
            Platform.OS === 'web' && ({ outlineWidth: 0, outlineStyle: 'none' } as any),
          ]}
          placeholder="Search conversations..."
          placeholderTextColor={isDark ? '#71717a' : '#a1a1aa'}
          value={searchQuery}
          onChangeText={onSearchChange}
        />
      </View>

      {/* User List - Empty for now since we're using modal */}
      <ScrollView style={styles.usersList} showsVerticalScrollIndicator={false}>
        {/* Empty state - users will be selected via modal */}
        {isMobile && onStartChat && (
          <View style={styles.emptyStateContainer}>
            <Ionicons name="chatbubbles-outline" size={48} color={isDark ? '#71717a' : '#a1a1aa'} />
            <ThemedText style={styles.emptyStateText}>No conversations yet</ThemedText>
            <TouchableOpacity onPress={onStartChat} style={styles.startChatButton}>
              <ThemedText style={styles.startChatButtonText}>
                Start to chat
              </ThemedText>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const getStyles = (isDark: boolean, isMobile: boolean, insets: { top: number; bottom: number; left: number; right: number }) => {
  const isWeb = Platform.OS === 'web';
  const webFontScale = isWeb ? 0.9 : 1;
  const compactPadding = 4;

  return StyleSheet.create({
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
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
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
    iconButton: {
      padding: compactPadding,
      borderRadius: 4,
    },
    emptyStateContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: compactPadding * 6,
      paddingTop: compactPadding * 10,
    },
    emptyStateText: {
      fontSize: Math.round(14 * webFontScale),
      color: isDark ? '#a1a1aa' : '#71717a',
      marginTop: compactPadding * 3,
      textAlign: 'center',
    },
    startChatButton: {
      marginTop: compactPadding * 4,
      paddingHorizontal: compactPadding * 4,
      paddingVertical: compactPadding * 2,
      borderRadius: 8,
      backgroundColor: '#1DB9A6',
    },
    startChatButtonText: {
      fontSize: Math.round(14 * webFontScale),
      fontWeight: '600',
      color: '#ffffff',
    },
  });
};


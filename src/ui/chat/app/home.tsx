import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/contexts/auth-context';
import { useUser } from '@/contexts/user-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useDeviceType } from '@/hooks/use-device-type';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

// Organization user data
interface OrgUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  avatar?: string;
  isOnline: boolean;
  lastSeen?: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'MEMBER';
  team?: string;
}

// Mock teams
const MOCK_TEAMS = ['Engineering', 'Design', 'Product', 'Sales', 'Marketing', 'Support'];

// Mock organization users with teams
const MOCK_ORG_USERS: OrgUser[] = [
  { id: 1, firstName: 'John', lastName: 'Doe', email: 'john@example.com', isOnline: true, role: 'ADMIN', team: 'Engineering' },
  { id: 2, firstName: 'Jane', lastName: 'Smith', email: 'jane@example.com', isOnline: false, role: 'MEMBER', team: 'Design' },
  { id: 3, firstName: 'Bob', lastName: 'Johnson', email: 'bob@example.com', isOnline: true, role: 'MEMBER', team: 'Engineering' },
  { id: 4, firstName: 'Alice', lastName: 'Williams', email: 'alice@example.com', isOnline: false, role: 'MEMBER', team: 'Product' },
  { id: 5, firstName: 'Charlie', lastName: 'Brown', email: 'charlie@example.com', isOnline: true, role: 'ADMIN', team: 'Sales' },
  { id: 6, firstName: 'David', lastName: 'Lee', email: 'david@example.com', isOnline: true, role: 'MEMBER', team: 'Engineering' },
  { id: 7, firstName: 'Emma', lastName: 'Wilson', email: 'emma@example.com', isOnline: false, role: 'MEMBER', team: 'Design' },
  { id: 8, firstName: 'Frank', lastName: 'Miller', email: 'frank@example.com', isOnline: true, role: 'MEMBER', team: 'Marketing' },
  { id: 9, firstName: 'Grace', lastName: 'Taylor', email: 'grace@example.com', isOnline: false, role: 'MEMBER', team: 'Support' },
  { id: 10, firstName: 'Henry', lastName: 'Davis', email: 'henry@example.com', isOnline: true, role: 'MEMBER', team: 'Product' },
  { id: 11, firstName: 'Ivy', lastName: 'Martinez', email: 'ivy@example.com', isOnline: false, role: 'MEMBER', team: 'Sales' },
  { id: 12, firstName: 'Jack', lastName: 'Anderson', email: 'jack@example.com', isOnline: true, role: 'MEMBER', team: 'Engineering' },
];

// Removed old chat-related interfaces and data

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const deviceType = useDeviceType();
  const { isAuthenticated, logout } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [onlineFilter, setOnlineFilter] = useState<'all' | 'online' | 'offline'>('all');
  const styles = getStyles(isDark, deviceType, false, insets);

  // useUser must be called unconditionally (React hooks rule)
  // This component only renders when UserProvider exists (via layout)
  const { userData, isLoading, hasOrganization } = useUser();

  // Filter users by team and online status
  const filteredUsers = MOCK_ORG_USERS.filter(user => {
    const teamMatch = !selectedTeam || user.team === selectedTeam;
    const onlineMatch = 
      onlineFilter === 'all' || 
      (onlineFilter === 'online' && user.isOnline) ||
      (onlineFilter === 'offline' && !user.isOnline);
    return teamMatch && onlineMatch;
  });

  // Calculate stats
  const totalUsers = MOCK_ORG_USERS.length;
  const onlineUsers = MOCK_ORG_USERS.filter(u => u.isOnline).length;
  const teamsCount = new Set(MOCK_ORG_USERS.map(u => u.team).filter(Boolean)).size;

  const handleLogout = async () => {
    // Navigate first to queue the navigation and start unmounting components
    // This prevents the "useUser must be used within a UserProvider" error
    router.replace('/auth');
    // Use requestAnimationFrame + setTimeout to ensure navigation is processed
    // This allows the component to unmount before UserProvider is removed
    requestAnimationFrame(() => {
      setTimeout(async () => {
        try {
          await logout();
        } catch (error) {
          // Ignore errors during logout transition - component is already unmounting
        }
      }, 0);
    });
  };

  useEffect(() => {
    // Redirect if not authenticated
    if (!isAuthenticated) {
      router.replace('/auth');
      return;
    }

    if (!isLoading && userData && !userData.orgId) {
      // No organization, redirect to organization creation
      router.replace('/organization');
    }
  }, [isLoading, userData, isAuthenticated, router]);

  // Don't render if not authenticated (will redirect)
  if (!isAuthenticated) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]} edges={['top', 'bottom']}>
        <ActivityIndicator size="large" color="#1DB9A6" />
      </SafeAreaView>
    );
  }

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]} edges={['top', 'bottom']}>
        <ActivityIndicator size="large" color="#1DB9A6" />
      </SafeAreaView>
    );
  }

  if (userData && !userData.orgId) {
    // Will redirect via useEffect
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]} edges={['top', 'bottom']}>
        <ActivityIndicator size="large" color="#1DB9A6" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Organization Dashboard */}
      <ScrollView style={styles.dashboard} showsVerticalScrollIndicator={false}>
        {/* Organization Header */}
        <View style={[styles.orgHeader, { backgroundColor: isDark ? '#18181b' : '#ffffff' }]}>
          <View style={styles.orgHeaderInfo}>
            <ThemedText style={styles.orgName}>{userData?.orgName || 'Organization'}</ThemedText>
            <ThemedText style={styles.orgType}>{userData?.orgType || 'Organization'}</ThemedText>
          </View>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={handleLogout}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          >
            <Ionicons name="log-out-outline" size={18} color={isDark ? '#a1a1aa' : '#71717a'} />
          </TouchableOpacity>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: isDark ? '#18181b' : '#ffffff' }]}>
            <ThemedText style={styles.statValue}>{totalUsers}</ThemedText>
            <ThemedText style={styles.statLabel}>Total Users</ThemedText>
          </View>
          <View style={[styles.statCard, { backgroundColor: isDark ? '#18181b' : '#ffffff' }]}>
            <ThemedText style={[styles.statValue, { color: '#10B981' }]}>{onlineUsers}</ThemedText>
            <ThemedText style={styles.statLabel}>Online</ThemedText>
          </View>
          <View style={[styles.statCard, { backgroundColor: isDark ? '#18181b' : '#ffffff' }]}>
            <ThemedText style={styles.statValue}>{teamsCount}</ThemedText>
            <ThemedText style={styles.statLabel}>Teams</ThemedText>
          </View>
        </View>

        {/* Filters */}
        <View style={styles.filtersContainer}>
          {/* Team Filter */}
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.teamFilter}
            contentContainerStyle={styles.teamFilterContent}
          >
            <TouchableOpacity
              style={[
                styles.filterChip,
                { 
                  backgroundColor: !selectedTeam 
                    ? (isDark ? 'rgba(29, 185, 166, 0.2)' : 'rgba(29, 185, 166, 0.12)')
                    : (isDark ? '#27272a' : '#f4f4f5')
                },
              ]}
              onPress={() => setSelectedTeam(null)}
            >
              <ThemedText style={styles.filterChipText}>All Teams</ThemedText>
            </TouchableOpacity>
            {MOCK_TEAMS.map((team) => (
              <TouchableOpacity
                key={team}
                style={[
                  styles.filterChip,
                  { 
                    backgroundColor: selectedTeam === team
                      ? (isDark ? 'rgba(29, 185, 166, 0.2)' : 'rgba(29, 185, 166, 0.12)')
                      : (isDark ? '#27272a' : '#f4f4f5')
                  },
                ]}
                onPress={() => setSelectedTeam(team)}
              >
                <ThemedText style={styles.filterChipText}>{team}</ThemedText>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Online Status Filter */}
          <View style={styles.statusFilter}>
            <TouchableOpacity
              style={[
                styles.statusFilterButton,
                { 
                  backgroundColor: onlineFilter === 'all'
                    ? (isDark ? 'rgba(29, 185, 166, 0.2)' : 'rgba(29, 185, 166, 0.12)')
                    : 'transparent'
                },
              ]}
              onPress={() => setOnlineFilter('all')}
            >
              <ThemedText style={styles.statusFilterText}>All</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.statusFilterButton,
                { 
                  backgroundColor: onlineFilter === 'online'
                    ? (isDark ? 'rgba(29, 185, 166, 0.2)' : 'rgba(29, 185, 166, 0.12)')
                    : 'transparent'
                },
              ]}
              onPress={() => setOnlineFilter('online')}
            >
              <Ionicons name="radio-button-on" size={12} color="#10B981" />
              <ThemedText style={styles.statusFilterText}>Online</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.statusFilterButton,
                { 
                  backgroundColor: onlineFilter === 'offline'
                    ? (isDark ? 'rgba(29, 185, 166, 0.2)' : 'rgba(29, 185, 166, 0.12)')
                    : 'transparent'
                },
              ]}
              onPress={() => setOnlineFilter('offline')}
            >
              <ThemedText style={styles.statusFilterText}>Offline</ThemedText>
            </TouchableOpacity>
          </View>
        </View>

        {/* Users List */}
        <View style={styles.usersSection}>
          <ThemedText style={styles.sectionTitle}>
            {selectedTeam ? `${selectedTeam} Team` : 'All Users'} ({filteredUsers.length})
          </ThemedText>
          {filteredUsers.map((user) => (
            <TouchableOpacity
              key={user.id}
              style={[styles.userCard, { backgroundColor: isDark ? '#18181b' : '#ffffff' }]}
            >
              <View style={styles.userCardContent}>
                <View style={styles.userAvatar}>
                  <ThemedText style={styles.userAvatarText}>
                    {user.firstName.charAt(0)}{user.lastName.charAt(0)}
                  </ThemedText>
                  {user.isOnline && <View style={styles.onlineIndicator} />}
                </View>
                <View style={styles.userCardInfo}>
                  <View style={styles.userCardNameRow}>
                    <ThemedText style={styles.userCardName}>
                      {user.firstName} {user.lastName}
                    </ThemedText>
                    {user.isOnline && (
                      <View style={styles.onlineBadge}>
                        <ThemedText style={styles.onlineBadgeText}>•</ThemedText>
                      </View>
                    )}
                  </View>
                  <ThemedText style={styles.userCardEmail}>{user.email}</ThemedText>
                  <View style={styles.userCardMeta}>
                    {user.team && (
                      <View style={styles.teamBadge}>
                        <ThemedText style={styles.teamBadgeText}>{user.team}</ThemedText>
                      </View>
                    )}
                    <View style={[styles.roleBadge, { 
                      backgroundColor: user.role === 'SUPER_ADMIN' || user.role === 'ADMIN'
                        ? (isDark ? 'rgba(29, 185, 166, 0.2)' : 'rgba(29, 185, 166, 0.12)')
                        : 'transparent'
                    }]}>
                      <ThemedText style={styles.roleBadgeText}>{user.role}</ThemedText>
                    </View>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (isDark: boolean, deviceType: 'phone' | 'tablet', sidebarCollapsed: boolean, insets: { top: number; bottom: number; left: number; right: number }) => {
  // Extreme spatial efficiency: minimal padding (4-8px)
  const isTablet = deviceType === 'tablet';
  const isWeb = Platform.OS === 'web';
  const webFontScale = isWeb ? 0.9 : 1;
  
  // Compact dimensions
  const compactPadding = 4;
  const compactMargin = 4;
  const avatarSize = 32;
  
  // Condensed typography
  const titleFontSize = Math.round(13 * webFontScale);
  const subtitleFontSize = Math.round(11 * webFontScale);
  const userNameFontSize = Math.round(12 * webFontScale);
  
  const baseStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#09090b' : '#ffffff',
    },
    dashboard: {
      flex: 1,
    },
    orgHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: compactPadding * 3,
      paddingTop: compactPadding * 3 + insets.top,
      paddingBottom: compactPadding * 2,
    },
    orgHeaderInfo: {
      flex: 1,
    },
    orgName: {
      fontSize: Math.round(18 * webFontScale),
      fontWeight: '600',
      color: isDark ? '#fafafa' : '#09090b',
      marginBottom: compactMargin / 2,
    },
    orgType: {
      fontSize: Math.round(11 * webFontScale),
      color: isDark ? '#a1a1aa' : '#71717a',
    },
    statsContainer: {
      flexDirection: 'row',
      padding: compactPadding * 2,
      gap: compactPadding * 2,
    },
    statCard: {
      flex: 1,
      padding: compactPadding * 3,
      borderRadius: 8,
      alignItems: 'center',
    },
    statValue: {
      fontSize: Math.round(20 * webFontScale),
      fontWeight: '600',
      color: isDark ? '#fafafa' : '#09090b',
      marginBottom: compactMargin,
    },
    statLabel: {
      fontSize: Math.round(11 * webFontScale),
      color: isDark ? '#a1a1aa' : '#71717a',
    },
    filtersContainer: {
      padding: compactPadding * 2,
      paddingTop: 0,
    },
    teamFilter: {
      marginBottom: compactPadding * 2,
    },
    teamFilterContent: {
      gap: compactPadding * 2,
    },
    filterChip: {
      paddingHorizontal: compactPadding * 3,
      paddingVertical: compactPadding * 2,
      borderRadius: 16,
    },
    filterChipText: {
      fontSize: Math.round(11 * webFontScale),
      color: isDark ? '#fafafa' : '#09090b',
      fontWeight: '500',
    },
    statusFilter: {
      flexDirection: 'row',
      gap: compactPadding * 2,
    },
    statusFilterButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: compactPadding,
      paddingHorizontal: compactPadding * 3,
      paddingVertical: compactPadding * 2,
      borderRadius: 16,
    },
    statusFilterText: {
      fontSize: Math.round(11 * webFontScale),
      color: isDark ? '#fafafa' : '#09090b',
      fontWeight: '500',
    },
    usersSection: {
      padding: compactPadding * 2,
    },
    sectionTitle: {
      fontSize: Math.round(13 * webFontScale),
      fontWeight: '600',
      color: isDark ? '#fafafa' : '#09090b',
      marginBottom: compactPadding * 2,
    },
    userCard: {
      borderRadius: 8,
      marginBottom: compactMargin * 2,
      padding: compactPadding * 3,
    },
    userCardContent: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    userAvatar: {
      width: avatarSize,
      height: avatarSize,
      borderRadius: avatarSize / 2,
      backgroundColor: isDark ? '#27272a' : '#e4e4e7',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: compactPadding * 3,
      position: 'relative',
    },
    userAvatarText: {
      color: isDark ? '#fafafa' : '#09090b',
      fontSize: Math.round(12 * webFontScale),
      fontWeight: '600',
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
      borderColor: isDark ? '#18181b' : '#fafafa',
    },
    userCardInfo: {
      flex: 1,
    },
    userCardNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: compactMargin / 2,
    },
    userCardName: {
      fontSize: Math.round(13 * webFontScale),
      fontWeight: '500',
      color: isDark ? '#fafafa' : '#09090b',
      marginRight: compactPadding,
    },
    onlineBadge: {
      backgroundColor: '#10B981',
      paddingHorizontal: 4,
      paddingVertical: 1,
      borderRadius: 4,
    },
    onlineBadgeText: {
      color: '#FFFFFF',
      fontSize: Math.round(10 * webFontScale),
      fontWeight: '600',
    },
    userCardEmail: {
      fontSize: Math.round(11 * webFontScale),
      color: isDark ? '#a1a1aa' : '#71717a',
      marginBottom: compactMargin,
    },
    userCardMeta: {
      flexDirection: 'row',
      gap: compactPadding * 2,
      alignItems: 'center',
    },
    teamBadge: {
      paddingHorizontal: compactPadding * 2,
      paddingVertical: compactPadding,
      borderRadius: 4,
      backgroundColor: isDark ? '#27272a' : '#f4f4f5',
    },
    teamBadgeText: {
      fontSize: Math.round(10 * webFontScale),
      color: isDark ? '#a1a1aa' : '#71717a',
      fontWeight: '500',
    },
    roleBadge: {
      paddingHorizontal: compactPadding * 2,
      paddingVertical: compactPadding,
      borderRadius: 4,
    },
    roleBadgeText: {
      fontSize: Math.round(10 * webFontScale),
      color: isDark ? '#a1a1aa' : '#71717a',
      fontWeight: '500',
    },
    iconButton: {
      padding: compactPadding,
      borderRadius: 4,
    },
  });

  return baseStyles;
};

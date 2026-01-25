import { ThemedText } from '@/components/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { ChatUser } from './types';
import { Ionicons } from '@expo/vector-icons';
import { websocketClient } from '@/services/websocket';
import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ChatHeaderProps {
  user: ChatUser;
  onBack?: () => void;
  isMobile: boolean;
}

export function ChatHeader({ user, onBack, isMobile }: ChatHeaderProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  const styles = getStyles(isDark, isMobile, insets);
  const avatarSize = 40;

  const [isConnected, setIsConnected] = useState(websocketClient.isConnected());
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'connecting'>(
    websocketClient.isConnected() ? 'connected' : 'disconnected'
  );
  useEffect(() => {
    const unsubscribeOpen = websocketClient.onEvent('open', () => {
      console.log('WebSocket connected');
      setIsConnected(true);
    });
  
    const unsubscribeClose = websocketClient.onEvent('close', () => {
      console.log('WebSocket disconnected');
      setIsConnected(false);
    });
  
    const unsubscribeError = websocketClient.onEvent('error', (error) => {
      console.error('WebSocket error:', error);
    });
  
    // Cleanup
    return () => {
      unsubscribeOpen();
      unsubscribeClose();
      unsubscribeError();
    };
  }, []);

  return (
    <View style={[styles.chatHeader, { backgroundColor: isDark ? '#18181b' : '#ffffff' }]}>
      {isMobile && onBack && (
        <TouchableOpacity
          style={styles.backButton}
          onPress={onBack}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
        >
          <Ionicons name="arrow-back" size={20} color={isDark ? '#fafafa' : '#09090b'} />
        </TouchableOpacity>
      )}
      <View style={styles.chatHeaderUser}>
        <View style={styles.chatAvatar}>
          <ThemedText style={styles.chatAvatarText}>
            {user.firstName.charAt(0)}{user.lastName.charAt(0)}
          </ThemedText>
        </View>
        <View style={styles.chatHeaderInfo}>
          <ThemedText style={styles.chatUserName}>
            {user.firstName} {user.lastName}
          </ThemedText>
          <ThemedText style={styles.chatUserStatus}>
            {user.email}
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const getStyles = (isDark: boolean, isMobile: boolean, insets: { top: number; bottom: number; left: number; right: number }) => {
  const isWeb = Platform.OS === 'web';
  const webFontScale = isWeb ? 0.9 : 1;
  const compactPadding = 4;
  const avatarSize = 40;

  return StyleSheet.create({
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
  });
};


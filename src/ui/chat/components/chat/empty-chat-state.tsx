import { ThemedText } from '@/components/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';

interface EmptyChatStateProps {
  onStartChat: () => void;
}

export function EmptyChatState({ onStartChat }: EmptyChatStateProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const styles = getStyles(isDark);

  return (
    <View style={styles.emptyState}>
      <Ionicons name="chatbubbles-outline" size={64} color={isDark ? '#71717a' : '#a1a1aa'} />
      <ThemedText style={styles.emptyStateText}>Select a conversation to start chatting</ThemedText>
      <TouchableOpacity onPress={onStartChat} style={styles.startChatLink}>
        <ThemedText style={[styles.startChatLinkText, { color: '#1DB9A6' }]}>
          Start to chat
        </ThemedText>
      </TouchableOpacity>
    </View>
  );
}

const getStyles = (isDark: boolean) => {
  const isWeb = Platform.OS === 'web';
  const webFontScale = isWeb ? 0.9 : 1;
  const compactPadding = 4;

  return StyleSheet.create({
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
  });
};


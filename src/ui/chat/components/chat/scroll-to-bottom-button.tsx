import { ThemedText } from '@/components/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface ScrollToBottomButtonProps {
  newMessagesCount: number;
  onPress: () => void;
}

export function ScrollToBottomButton({ newMessagesCount, onPress }: ScrollToBottomButtonProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const styles = getStyles(isDark);

  if (newMessagesCount === 0) return null;

  return (
    <TouchableOpacity
      style={styles.scrollToBottomButton}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Ionicons name="arrow-down" size={20} color="#FFFFFF" />
      {newMessagesCount > 0 && (
        <View style={styles.newMessagesBadge}>
          <ThemedText style={styles.newMessagesCount}>
            {newMessagesCount > 99 ? '99+' : newMessagesCount}
          </ThemedText>
        </View>
      )}
    </TouchableOpacity>
  );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
  scrollToBottomButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1DB9A6',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    zIndex: 1000,
  },
  newMessagesBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: isDark ? '#000000' : '#ffffff',
  },
  newMessagesCount: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});


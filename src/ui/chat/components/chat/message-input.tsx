import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { RefObject } from 'react';
import { Platform, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface MessageInputProps {
  messageText: string;
  onMessageChange: (text: string) => void;
  onSend: () => void;
  inputRef?: RefObject<TextInput | null>;
  isMobile: boolean;
}

export function MessageInput({ messageText, onMessageChange, onSend, inputRef, isMobile }: MessageInputProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  const styles = getStyles(isDark, isMobile, insets);

  const handleKeyPress = (e: any) => {
    if (Platform.OS === 'web' && e.nativeEvent.key === 'Enter' && !e.nativeEvent.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  return (
    <View style={[styles.inputContainer, { backgroundColor: isDark ? '#18181b' : '#ffffff' }]}>
      <View style={[styles.messageInputWrapper, { backgroundColor: isDark ? '#27272a' : '#f4f4f5' }]}>
        <TextInput
          ref={inputRef}
          style={[
            styles.messageInput,
            { color: isDark ? '#fafafa' : '#09090b' },
            Platform.OS === 'web' && ({ outlineWidth: 0, outlineStyle: 'none' } as any),
          ]}
          placeholder="Type a message..."
          placeholderTextColor={isDark ? '#71717a' : '#a1a1aa'}
          multiline
          value={messageText}
          onChangeText={onMessageChange}
          onSubmitEditing={onSend}
          onKeyPress={handleKeyPress}
        />
      </View>
      <TouchableOpacity style={styles.sendButton} onPress={onSend}>
        <Ionicons name="send" size={20} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const getStyles = (isDark: boolean, isMobile: boolean, insets: { top: number; bottom: number; left: number; right: number }) => {
  const isWeb = Platform.OS === 'web';
  const webFontScale = isWeb ? 0.9 : 1;
  const compactPadding = 4;

  return StyleSheet.create({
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
  });
}


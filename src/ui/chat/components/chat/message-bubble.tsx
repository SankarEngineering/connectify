import { ThemedText } from '@/components/themed-text';
import { useUser } from '@/contexts/user-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Platform, StyleSheet, View } from 'react-native';
import { MessageStatusIndicator } from './message-status-icons';
import { Message } from './types';

interface MessageBubbleProps {
  message: Message;
  chatUserId: number;
}

export function MessageBubble({ message, chatUserId }: MessageBubbleProps) {
  const { userData } = useUser();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const styles = getStyles(isDark);
  
  // Check if message is from current user (not the other user in the chat)
  const isMe = userData?.user?.id ? message.senderId === userData.user.id : message.senderId !== chatUserId;
  
  // Check if message is multi-line (contains newline characters)
  const hasExplicitNewlines = message.message.includes('\n');
  // Consider messages longer than ~35 characters as likely to wrap to multiple lines
  const isLongMessage = message.message.length > 35;
  const isMultiLine = hasExplicitNewlines || isLongMessage;
  
  const timestamp = new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <View style={[styles.bubble, isMe ? styles.myBubble : styles.theirBubble]}>
      {isMultiLine ? (
        // Multi-line: message wraps, time/receipt on separate line
        <>
          <ThemedText style={isMe ? styles.myText : styles.theirText}>
            {message.message}
          </ThemedText>
          <View style={styles.messageFooter}>
            <ThemedText style={[styles.timestamp, isMe ? styles.myTimestamp : styles.theirTimestamp]}>
              {timestamp}
            </ThemedText>
            {isMe && <MessageStatusIndicator status={message.status} />}
          </View>
        </>
      ) : (
        // Single-line: message, time, and receipt on same line (message can wrap naturally)
        <View style={styles.singleLineContainer}>
          <ThemedText style={[isMe ? styles.myText : styles.theirText, styles.singleLineText]}>
            {message.message}
          </ThemedText>
          <View style={styles.inlineFooter}>
            <ThemedText style={[styles.timestamp, isMe ? styles.myTimestamp : styles.theirTimestamp, styles.inlineTimestamp]}>
              {timestamp}
            </ThemedText>
            {isMe && <MessageStatusIndicator status={message.status} />}
          </View>
        </View>
      )}
    </View>
  );
}

const getStyles = (isDark: boolean) => {
  const isWeb = Platform.OS === 'web';
  const webFontScale = isWeb ? 0.9 : 1;

  return StyleSheet.create({
    bubble: {
      maxWidth: '85%',
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 18,
      elevation: 1,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 1,
    },
    myBubble: {
      alignSelf: 'flex-end',
      backgroundColor: '#007AFF',
      borderBottomRightRadius: 2,
    },
    theirBubble: {
      alignSelf: 'flex-start',
      backgroundColor: isDark ? '#262626' : '#F2F2F7',
      borderBottomLeftRadius: 2,
    },
    myText: {
      color: '#FFFFFF',
      fontSize: 16 * webFontScale,
    },
    theirText: {
      color: isDark ? '#FFFFFF' : '#000000',
      fontSize: 16 * webFontScale,
    },
    messageFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      marginTop: 4,
    },
    singleLineContainer: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: 6,
    },
    singleLineText: {
      flex: 1,
      marginRight: 6,
      flexShrink: 1,
      flexWrap: 'wrap',
    },
    inlineFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      flexShrink: 0,
    },
    timestamp: {
      fontSize: 10,
      opacity: 0.7,
    },
    inlineTimestamp: {
      marginRight: 0,
    },
    myTimestamp: {
      color: 'rgba(255, 255, 255, 0.7)',
    },
    theirTimestamp: {
      color: isDark ? '#a1a1aa' : '#71717a',
    },
  });
};


import { ThemedText } from '@/components/themed-text';
import { useUser } from '@/contexts/user-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  StyleSheet,
  View
} from 'react-native';
import { MessageBubble } from './message-bubble';
import { MessageToast, ToastData } from './message-toast';
import { ScrollToBottomButton } from './scroll-to-bottom-button';
import { ChatUser, Message, MessageStatus } from './types';
import { useMessages } from './use-messages';

interface MessagesListProps {
  user: ChatUser;
}

export interface MessagesListRef {
  addMessage: (message: Message) => void;
  updateMessageStatus: (messageId: number, status: MessageStatus) => void;
}

export const MessagesList = forwardRef<MessagesListRef, MessagesListProps>(({ user }, ref) => {
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [newMessagesCount, setNewMessagesCount] = useState(0);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastData, setToastData] = useState<ToastData | null>(null);
  const { userData } = useUser();
  
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const styles = getStyles(isDark);
  const flatListRef = useRef<FlatList>(null);
  const scrollOffsetRef = useRef<number>(0);
  const contentHeightRef = useRef<number>(0);
  const isInitialLoadRef = useRef<boolean>(true);
  const shouldMaintainScrollRef = useRef<boolean>(false);
  const lastIsAtBottomUpdateRef = useRef<number>(0);

  // Handle new message notification
  const handleNewMessage = useCallback((message: Message) => {
    const currentUserId = userData?.user?.id;
    const isReceivedMessage = currentUserId ? message.senderId !== currentUserId : false;
    
    if (isReceivedMessage) {
      setNewMessagesCount((count) => count + 1);
    }
  }, [userData?.user?.id]);

  // Handle notification
  const handleNotification = useCallback((messageText: string, senderName: string) => {
    if (Platform.OS === 'web') {
      setToastData({
        senderName,
        message: messageText,
        firstName: user.firstName,
        lastName: user.lastName,
      });
      setToastVisible(true);
    }
  }, [user.firstName, user.lastName]);

  // Use messages hook
  const {
    messages,
    isLoading,
    isLoadingMore,
    hasMorePages,
    loadPreviousMessages,
    addMessage,
    updateMessageStatus,
  } = useMessages({
    user,
    onNewMessage: handleNewMessage,
    onNotification: handleNotification,
  });

  // Expose methods to parent via ref
  useImperativeHandle(ref, () => ({
    addMessage,
    updateMessageStatus,
  }), [addMessage, updateMessageStatus]);

  // Auto-scroll to bottom on initial load
  useEffect(() => {
    if (isInitialLoadRef.current && messages.length > 0 && !isLoading) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: false });
        isInitialLoadRef.current = false;
        setIsAtBottom(true);
      }, 200);
    }
  }, [messages.length, isLoading]);

  // Reset initial load flag when user changes
  useEffect(() => {
    isInitialLoadRef.current = true;
  }, [user.id]);

  // Handle scroll events
  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    
    scrollOffsetRef.current = contentOffset.y;
    contentHeightRef.current = contentSize.height;
    
    const paddingToBottom = 100;
    const paddingToTop = 200;
    const isNearBottom = contentOffset.y + layoutMeasurement.height >= contentSize.height - paddingToBottom;
    const isNearTop = contentOffset.y <= paddingToTop;
    
    // Throttle isAtBottom updates
    const now = Date.now();
    if (now - lastIsAtBottomUpdateRef.current > 100) {
      setIsAtBottom(isNearBottom);
      lastIsAtBottomUpdateRef.current = now;
    }
    
    // Clear new messages count when scrolling to bottom
    if (isNearBottom && newMessagesCount > 0) {
      setNewMessagesCount(0);
    }
    
    // Load previous messages when scrolling near the top
    if (isNearTop && hasMorePages && !isLoadingMore && !isLoading && messages.length > 0) {
      shouldMaintainScrollRef.current = true;
      loadPreviousMessages();
    }
  }, [newMessagesCount, hasMorePages, isLoadingMore, isLoading, loadPreviousMessages, messages.length]);

  // Handle scroll to bottom button click
  const handleScrollToBottom = useCallback(() => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
      setNewMessagesCount(0);
      setIsAtBottom(true);
    }, 100);
  }, []);

  // Render individual message
  const renderItem: ListRenderItem<Message> = ({ item }) => (
    <MessageBubble message={item} chatUserId={user.id} />
  );

  return (
    <View style={styles.messagesContainer}>
      {Platform.OS === 'web' && (
        <MessageToast
          toastData={toastData}
          visible={toastVisible}
          onHide={() => {
            setToastVisible(false);
            setToastData(null);
          }}
        />
      )}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        onContentSizeChange={(contentWidth, contentHeight) => {
          const currentContentHeight = contentHeightRef.current;
          contentHeightRef.current = contentHeight;
          
          // Maintain scroll position when loading previous messages
          if (shouldMaintainScrollRef.current && currentContentHeight > 0) {
            const heightDifference = contentHeight - currentContentHeight;
            setTimeout(() => {
              if (flatListRef.current && heightDifference > 0) {
                flatListRef.current.scrollToOffset({
                  offset: scrollOffsetRef.current + heightDifference,
                  animated: false,
                });
              }
              shouldMaintainScrollRef.current = false;
            }, 100);
            return;
          }
          
          // Auto-scroll to bottom on initial load
          if (isInitialLoadRef.current && messages.length > 0 && !isLoading) {
            setTimeout(() => {
              flatListRef.current?.scrollToEnd({ animated: false });
              isInitialLoadRef.current = false;
              setIsAtBottom(true);
            }, 100);
          }
        }}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyChatState}>
              <ThemedText style={styles.emptyChatText}>
                Start a conversation with {user.firstName}
              </ThemedText>
            </View>
          ) : null
        }
        ListHeaderComponent={
          isLoadingMore ? (
            <View style={styles.loadingMoreContainer}>
              <ActivityIndicator size="small" color="#1DB9A6" />
            </View>
          ) : null
        }
      />
      {newMessagesCount > 0 && !isAtBottom && (
        <ScrollToBottomButton
          newMessagesCount={newMessagesCount}
          onPress={handleScrollToBottom}
        />
      )}
    </View>
  );
});

const getStyles = (isDark: boolean) => {
  const isWeb = Platform.OS === 'web';
  const webFontScale = isWeb ? 0.9 : 1;

  return StyleSheet.create({
    messagesContainer: {
      flex: 1,
      backgroundColor: isDark ? '#000000' : '#ffffff',
    },
    listContent: {
      paddingHorizontal: 16,
      paddingVertical: 20,
      flexGrow: 1,
      gap: 12,
    },
    emptyChatState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingBottom: 100,
    },
    emptyChatText: {
      fontSize: 14 * webFontScale,
      color: isDark ? '#a1a1aa' : '#71717a',
    },
    loadingMoreContainer: {
      paddingVertical: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
};

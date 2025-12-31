import { ThemedText } from '@/components/themed-text';
import { useUser } from '@/contexts/user-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { apiClient, MessageResponse } from '@/services/api';
import { websocketClient, WebSocketMessage } from '@/services/websocket';
import { Ionicons } from '@expo/vector-icons';
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  ListRenderItem,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  StyleSheet,
  TouchableOpacity,
  Vibration,
  View
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { ChatUser, Message, MessageStatus } from './types';

interface MessagesListProps {
  user: ChatUser;
}

export interface MessagesListRef {
  addMessage: (message: Message) => void;
  updateMessageStatus: (messageId: number, status: MessageStatus) => void;
}

// SVG Icons for message status (WhatsApp style)
const SingleTickIcon = ({ color = 'rgba(255, 255, 255, 0.7)', size = 16 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 16 11" style={statusStyles.icon} preserveAspectRatio="xMidYMid meet">
    <Path
      d="M11.0714 0.652832C10.991 0.585124 10.8894 0.55127 10.7667 0.55127C10.6186 0.55127 10.4916 0.610514 10.3858 0.729004L4.19688 8.36523L1.79112 6.09277C1.7488 6.04622 1.69802 6.01025 1.63877 5.98486C1.57953 5.95947 1.51817 5.94678 1.45469 5.94678C1.32351 5.94678 1.20925 5.99544 1.11192 6.09277L0.800883 6.40381C0.707784 6.49268 0.661235 6.60482 0.661235 6.74023C0.661235 6.87565 0.707784 6.98991 0.800883 7.08301L3.79698 10.0791C3.94509 10.2145 4.11224 10.2822 4.29844 10.2822C4.40424 10.2822 4.5058 10.259 4.60313 10.2124C4.70046 10.1659 4.78086 10.1003 4.84434 10.0156L11.4903 1.59863C11.5623 1.5013 11.5982 1.40186 11.5982 1.30029C11.5982 1.14372 11.5348 1.01888 11.4078 0.925781L11.0714 0.652832Z"
      fill={color}
    />
  </Svg>
);

const DoubleTickIcon = ({ color = 'rgba(255, 255, 255, 0.7)', size = 16 }: { color?: string; size?: number }) => (
  <Svg width={size} height={(size * 11) / 16} viewBox="0 0 16 11" style={statusStyles.icon} preserveAspectRatio="xMidYMid meet">
    <Path
      d="M11.0714 0.652832C10.991 0.585124 10.8894 0.55127 10.7667 0.55127C10.6186 0.55127 10.4916 0.610514 10.3858 0.729004L4.19688 8.36523L1.79112 6.09277C1.7488 6.04622 1.69802 6.01025 1.63877 5.98486C1.57953 5.95947 1.51817 5.94678 1.45469 5.94678C1.32351 5.94678 1.20925 5.99544 1.11192 6.09277L0.800883 6.40381C0.707784 6.49268 0.661235 6.60482 0.661235 6.74023C0.661235 6.87565 0.707784 6.98991 0.800883 7.08301L3.79698 10.0791C3.94509 10.2145 4.11224 10.2822 4.29844 10.2822C4.40424 10.2822 4.5058 10.259 4.60313 10.2124C4.70046 10.1659 4.78086 10.1003 4.84434 10.0156L11.4903 1.59863C11.5623 1.5013 11.5982 1.40186 11.5982 1.30029C11.5982 1.14372 11.5348 1.01888 11.4078 0.925781L11.0714 0.652832ZM8.6212 8.32715C8.43077 8.20866 8.2488 8.09017 8.0753 7.97168C7.99489 7.89128 7.8891 7.85107 7.75791 7.85107C7.6098 7.85107 7.4892 7.90397 7.3961 8.00977L7.10411 8.33984C7.01947 8.43717 6.97715 8.54508 6.97715 8.66357C6.97715 8.79476 7.0237 8.90902 7.1168 9.00635L8.1959 10.0791C8.33132 10.2145 8.49636 10.2822 8.69102 10.2822C8.79681 10.2822 8.89838 10.259 8.99571 10.2124C9.09304 10.1659 9.17556 10.1003 9.24327 10.0156L15.8639 1.62402C15.9358 1.53939 15.9718 1.43994 15.9718 1.32568C15.9718 1.1818 15.9125 1.05697 15.794 0.951172L15.4386 0.678223C15.3582 0.610514 15.2587 0.57666 15.1402 0.57666C14.9964 0.57666 14.8715 0.635905 14.7657 0.754395L8.6212 8.32715Z"
      fill={color}
    />
  </Svg>
);

const ClockIcon = ({ color = 'rgba(255, 255, 255, 0.7)', size = 16 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 16 16" style={statusStyles.icon}>
    <Circle
      cx="8"
      cy="8"
      r="6.5"
      stroke={color}
      strokeWidth="1.5"
      fill="none"
    />
    <Path
      d="M8 4v4l3 2"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      fill="none"
    />
  </Svg>
);

const ErrorIcon = ({ color = '#FF3B30', size = 16 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 16 16" style={statusStyles.icon}>
    <Circle
      cx="8"
      cy="8"
      r="6.5"
      stroke={color}
      strokeWidth="1.5"
      fill="none"
    />
    <Path
      d="M8 5v6M5 8h6"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </Svg>
);

// Message status indicator component
function MessageStatusIndicator({ status }: { status?: MessageStatus }) {
  if (!status) return null;
  
  switch (status) {
    case 'sending':
      return <ClockIcon color="rgba(255, 255, 255, 0.7)" size={16} />;
    case 'sent':
      return <SingleTickIcon color="rgba(255, 255, 255, 0.7)" size={16} />;
    case 'delivered':
      return <DoubleTickIcon color="rgba(255, 255, 255, 0.7)" size={16} />;
    case 'read':
      return <DoubleTickIcon color="#53BDEB" size={16} />;
    case 'failed':
      return <ErrorIcon color="#FF3B30" size={16} />;
    default:
      return null;
  }
}

const statusStyles = StyleSheet.create({
  icon: {
    marginLeft: 4,
  },
});

// Toast component for web
interface ToastData {
  senderName: string;
  message: string;
  firstName: string;
  lastName: string;
}

function Toast({ toastData, visible, onHide }: { toastData: ToastData | null; visible: boolean; onHide: () => void }) {
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }).start();

      const timer = setTimeout(() => {
        Animated.timing(slideAnim, {
          toValue: -100,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          onHide();
        });
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [visible, slideAnim, onHide]);

  if (!visible || !toastData) return null;

  const avatarInitials = `${toastData.firstName.charAt(0)}${toastData.lastName.charAt(0)}`.toUpperCase();

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 12,
          left: '50%',
          marginLeft: -100,
          width: 200,
          backgroundColor: isDark ? '#27272a' : '#ffffff',
          paddingHorizontal: 10,
          paddingVertical: 8,
          borderRadius: 8,
          zIndex: 10000,
          transform: [{ translateY: slideAnim }],
          elevation: 6,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.25,
          shadowRadius: 4,
          borderWidth: 1,
          borderColor: isDark ? '#3f3f46' : '#e4e4e7',
        },
      ]}
    >
      {/* Username in corner - small text */}
      <View style={{ position: 'absolute', top: 6, right: 8 }}>
        <ThemedText
          style={{
            color: isDark ? '#71717a' : '#a1a1aa',
            fontSize: 9,
            fontWeight: '500',
          }}
          numberOfLines={1}
        >
          {toastData.senderName}
        </ThemedText>
      </View>
      
      {/* Main content: Avatar and Message */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
        {/* User Avatar - smaller */}
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: '#1DB9A6',
            justifyContent: 'center',
            alignItems: 'center',
            flexShrink: 0,
          }}
        >
          <ThemedText style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '600' }}>
            {avatarInitials}
          </ThemedText>
        </View>
        
        {/* Message Content */}
        <View style={{ flex: 1, minWidth: 0 }}>
          <ThemedText
            style={{
              color: isDark ? '#fafafa' : '#09090b',
              fontSize: 11,
            }}
            numberOfLines={2}
          >
            {toastData.message}
          </ThemedText>
        </View>
      </View>
    </Animated.View>
  );
}

export const MessagesList = forwardRef<MessagesListRef, MessagesListProps>(({ user }, ref) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [newMessagesCount, setNewMessagesCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [hasMorePages, setHasMorePages] = useState(true);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastData, setToastData] = useState<{ senderName: string; message: string; firstName: string; lastName: string } | null>(null);
  const { userData } = useUser();
  
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const styles = getStyles(isDark);
  const flatListRef = useRef<FlatList>(null);
  const lastMessageIdRef = useRef<number | null>(null);
  const scrollOffsetRef = useRef<number>(0);
  const contentHeightRef = useRef<number>(0);
  const isInitialLoadRef = useRef<boolean>(true);
  const shouldMaintainScrollRef = useRef<boolean>(false);
  const isLoadingMoreRef = useRef<boolean>(false);
  const lastLoadTimeRef = useRef<number>(0);
  const lastIsAtBottomUpdateRef = useRef<number>(0);

  // Play sound for received message
  const playMessageSound = useCallback(() => {
    try {
      if (Platform.OS === 'web') {
        // Use Web Audio API for web
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.2);
      } else {
        // Use vibration for mobile as a simple notification
        Vibration.vibrate(100);
      }
    } catch (error) {
      console.warn('[MessagesList] Could not play sound:', error);
    }
  }, []);

  // Show notification for received message
  const showNotification = useCallback((messageText: string, senderName: string) => {
    if (Platform.OS === 'web') {
      // Show toast for web with user info
      setToastData({
        senderName,
        message: messageText,
        firstName: user.firstName,
        lastName: user.lastName,
      });
      setToastVisible(true);
    } else {
      // For mobile, we'll use a simple approach - could be enhanced with expo-notifications later
      console.log(`[Notification] ${senderName}: ${messageText}`);
    }
  }, [user.firstName, user.lastName]);

  // Expose addMessage and updateMessageStatus methods to parent via ref
  useImperativeHandle(ref, () => ({
    addMessage: (message: Message) => {
      setMessages((prev) => {
        // Avoid duplicates by checking if message already exists
        if (prev.find(m => m.id === message.id)) return prev;
        
        // Check if message is received (not sent by current user)
        const currentUserId = userData?.user?.id;
        const isReceivedMessage = currentUserId ? message.senderId !== currentUserId : false;
        
        // If message is received, play sound and show notification
        if (isReceivedMessage) {
          playMessageSound();
          showNotification(message.message, user.firstName);
        }
        
        // Don't auto-scroll for any messages - user controls scrolling manually
        if (isReceivedMessage) {
          // Received message - increment count
          setNewMessagesCount((count) => count + 1);
        }
        
        return [...prev, message];
      });
    },
    updateMessageStatus: (messageId: number, status: MessageStatus) => {
      setMessages((prev) => 
        prev.map(m => m.id === messageId ? { ...m, status } : m)
      );
    },
  }), [isAtBottom, userData?.user?.id, user.firstName, playMessageSound, showNotification]);

  /**
   * 1. Initial Load: Fetch history from REST API
   */
  const fetchHistory = useCallback(async () => {
    if (!userData?.user?.id) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      
      // Fetch messages with pagination (default: page 0, size 50)
      const response = await apiClient.getMessages(user.id, {
        page: 0,
        size: 50,
        sort: ['createdTime,desc'], // Most recent first
      });

      // Transform API response to Message format
      const transformedMessages: Message[] = (response.content || []).map((msg: MessageResponse) => {
        const currentUserId = userData.user.id;
        const isFromCurrentUser = msg.userId === currentUserId;
        
        return {
          id: msg.id,
          senderId: msg.userId,
          receiverId: msg.toUserId,
          message: msg.message,
          timestamp: new Date(msg.createdAt).getTime(),
          isRead: false, // Default to false, can be updated based on your read receipt logic
          messageType: 'TEXT',
          status: isFromCurrentUser ? msg.status as MessageStatus : undefined,
        };
      });

      // Reverse to show oldest first (for chat UI)
      const reversedMessages = transformedMessages.reverse();
      setMessages(reversedMessages);
      
      // Set pagination state
      setCurrentPage(response.number || 0);
      setHasMorePages(!response.last);
      
      // Set the last message ID after loading
      if (reversedMessages.length > 0) {
        lastMessageIdRef.current = reversedMessages[reversedMessages.length - 1].id;
      }
      
      // Reset scroll state
      setIsAtBottom(true); // Set to true so we can scroll to bottom on initial load
      setNewMessagesCount(0);
      isInitialLoadRef.current = true;
    } catch (error) {
      console.error("Error fetching chat history:", error);
      setMessages([]);
      setHasMorePages(false);
    } finally {
      setIsLoading(false);
    }
  }, [user.id, userData?.user?.id]);

  // Load previous messages (pagination)
  const loadPreviousMessages = useCallback(async () => {
    // Prevent redundant calls using ref check
    if (!userData?.user?.id || isLoadingMoreRef.current || !hasMorePages) return;
    
    // Debounce: prevent loading if called within last 500ms
    const now = Date.now();
    if (now - lastLoadTimeRef.current < 500) return;
    lastLoadTimeRef.current = now;

    try {
      isLoadingMoreRef.current = true;
      setIsLoadingMore(true);
      const nextPage = currentPage + 1;
      
      // Fetch previous page
      const response = await apiClient.getMessages(user.id, {
        page: nextPage,
        size: 50,
        sort: ['createdTime,desc'], // Most recent first
      });

      if (response.content && response.content.length > 0) {
        // Transform API response to Message format
        const transformedMessages: Message[] = response.content.map((msg: MessageResponse) => {
          const currentUserId = userData.user.id;
          const isFromCurrentUser = msg.userId === currentUserId;
          
          return {
            id: msg.id,
            senderId: msg.userId,
            receiverId: msg.toUserId,
            message: msg.message,
            timestamp: new Date(msg.createdAt).getTime(),
            isRead: false,
            messageType: 'TEXT',
            status: isFromCurrentUser ? 'sent' as MessageStatus : undefined,
          };
        });

        // Reverse to show oldest first (for chat UI)
        const reversedMessages = transformedMessages.reverse();
        
        // Get current scroll position before adding messages
        const currentScrollOffset = scrollOffsetRef.current;
        const currentContentHeight = contentHeightRef.current;
        
        // Set flag to maintain scroll position
        shouldMaintainScrollRef.current = true;
        
        // Prepend new messages to the beginning
        setMessages((prev) => {
          // Combine and sort by timestamp to ensure correct order
          const combined = [...reversedMessages, ...prev];
          // Remove duplicates by id
          const unique = combined.filter((msg, index, self) => 
            index === self.findIndex(m => m.id === msg.id)
          );
          return unique;
        });
        
        // Update pagination state
        setCurrentPage(response.number || nextPage);
        setHasMorePages(!response.last);
        
        // Maintain scroll position after loading
        setTimeout(() => {
          if (flatListRef.current && contentHeightRef.current > currentContentHeight) {
            const heightDifference = contentHeightRef.current - currentContentHeight;
            flatListRef.current.scrollToOffset({
              offset: currentScrollOffset + heightDifference,
              animated: false,
            });
            shouldMaintainScrollRef.current = false;
          }
        }, 100);
      } else {
        setHasMorePages(false);
      }
    } catch (error) {
      console.error("Error loading previous messages:", error);
      setHasMorePages(false);
    } finally {
      isLoadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [user.id, userData?.user?.id, currentPage, hasMorePages]);

  // Auto-scroll to bottom on initial load after messages are loaded
  useEffect(() => {
    if (isInitialLoadRef.current && messages.length > 0 && !isLoading) {
      // Small delay to ensure FlatList has rendered
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: false });
        isInitialLoadRef.current = false;
        setIsAtBottom(true);
      }, 200);
    }
  }, [messages.length, isLoading]);

  // Reset pagination when user changes
  useEffect(() => {
    setCurrentPage(0);
    setHasMorePages(true);
    setMessages([]);
    isInitialLoadRef.current = true; // Reset initial load flag for new user
  }, [user.id]);

  /**
   * 2. Real-time: Connect to WebSocket and subscribe to message queue
   */
  useEffect(() => {
    fetchHistory();

    if (!userData?.user?.id) {
      return;
    }

    const userId = userData.user.id;
    const destination = `/queue/message/${userId}`;
    let unsubscribe: (() => void) | null = null;

    // Wait for connection and then subscribe
    const setupSubscription = async () => {
      try {
        // Ensure WebSocket is connected
        if (!websocketClient.isConnected()) {
          await websocketClient.waitForConnection(5000);
        }

        // Subscribe to the message queue
        unsubscribe = websocketClient.subscribe(destination, (wsMessage: WebSocketMessage | any) => {
          try {
            const messageData = JSON.parse(wsMessage.message);
            
            let timestamp = Date.now();
            if (messageData.createdAt) {
              try {
                const dateStr = messageData.createdAt.includes('T') 
                  ? messageData.createdAt 
                  : messageData.createdAt.replace(' ', 'T');
                timestamp = new Date(dateStr).getTime();
                if (isNaN(timestamp)) {
                  timestamp = Date.now();
                }
              } catch (error) {
                console.warn('[MessagesList] Error parsing createdAt:', error);
                timestamp = Date.now();
              }
            }
            
            // Transform to Message format
            const newMessage: Message = {
              id: messageData.id || Date.now(),
              senderId: messageData.userId || messageData.senderId,
              receiverId: messageData.toUserId || messageData.receiverId,
              message: messageData.message,
              timestamp,
              isRead: false,
              messageType: messageData.messageType || 'TEXT',
              status: messageData.userId === userId ? 'sent' as MessageStatus : undefined,
              clientId: messageData.clientId,
            };

            // Append or replace by clientId
            setMessages((prev) => {
              // If message has clientId, check if we need to replace an existing message
              if (messageData.clientId) {
                const existingIndex = prev.findIndex(m => 
                  m.clientId === messageData.clientId
                );
                if (existingIndex !== -1) {
                  // Replace the existing message with the server response
                  const updated = [...prev];
                  updated[existingIndex] = newMessage;
                  return updated;
                }
              }
              
              // Check for duplicate by id
              if (prev.find(m => m.id === newMessage.id)) {
                return prev;
              }
              
              // Check if this is a new message (not replacing existing)
              const isNewMessage = !messageData.clientId || 
                prev.findIndex(m => m.clientId === messageData.clientId) === -1;
              
              // Check if message is received (not sent by current user)
              const isReceivedMessage = messageData.userId !== userId;
              
              // Append new message first
              const updatedMessages = [...prev, newMessage];
              
              // Handle new messages - no auto-scroll, user controls scrolling manually
              if (isNewMessage && isReceivedMessage) {
                // Play sound for received message
                playMessageSound();
                
                // Show notification/toast
                showNotification(newMessage.message, user.firstName);
                
                // Don't auto-scroll for received messages - just increment count
                setNewMessagesCount((count) => count + 1);
              }
              
              return updatedMessages;
            });
          } catch (error) {
            console.error('[MessagesList] Error processing WebSocket message:', error);
          }
        });

        if (!unsubscribe) {
          console.warn('[MessagesList] Failed to subscribe to message queue');
        }
      } catch (error) {
        console.error('[MessagesList] Error setting up WebSocket subscription:', error);
      }
    };

    setupSubscription();

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [user.id, userData?.user?.id, fetchHistory, playMessageSound, showNotification]);

  /**
   * Handle scroll events to detect if user is at bottom or top
   */
  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    
    // Store scroll position for maintaining position after loading
    scrollOffsetRef.current = contentOffset.y;
    contentHeightRef.current = contentSize.height;
    
    const paddingToBottom = 100; // Threshold for considering "at bottom"
    const paddingToTop = 200; // Threshold for loading more messages
    const isNearBottom = contentOffset.y + layoutMeasurement.height >= contentSize.height - paddingToBottom;
    const isNearTop = contentOffset.y <= paddingToTop;
    
    // Throttle isAtBottom updates to prevent excessive state updates
    const now = Date.now();
    if (now - lastIsAtBottomUpdateRef.current > 100) {
      setIsAtBottom(isNearBottom);
      lastIsAtBottomUpdateRef.current = now;
    }
    
    // If user scrolls to bottom, clear new messages count
    if (isNearBottom && newMessagesCount > 0) {
      setNewMessagesCount(0);
    }
    
    // Load previous messages when scrolling near the top
    // Use ref check to prevent redundant calls even if state hasn't updated yet
    if (isNearTop && hasMorePages && !isLoadingMoreRef.current && !isLoading) {
      loadPreviousMessages();
    }
  }, [newMessagesCount, hasMorePages, isLoading, loadPreviousMessages]);

  /**
   * Handle scroll to bottom button click
   */
  const handleScrollToBottom = useCallback(() => {
    // Ensure we scroll to the actual end
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
      setNewMessagesCount(0);
      setIsAtBottom(true);
    }, 100);
  }, []);

  /**
   * UI: Render individual message bubbles
   */
  const renderItem: ListRenderItem<Message> = ({ item }) => {
    // Check if message is from current user (not the other user in the chat)
    const isMe = userData?.user?.id ? item.senderId === userData.user.id : item.senderId !== user.id;
    
    // Check if message is multi-line (contains newline characters)
    // For messages that wrap naturally, we'll always show timestamp on separate line
    const hasExplicitNewlines = item.message.includes('\n');
    // Consider messages longer than ~35 characters as likely to wrap to multiple lines
    const isLongMessage = item.message.length > 35;
    const isMultiLine = hasExplicitNewlines || isLongMessage;
    
    const timestamp = new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    return (
      <View style={[styles.bubble, isMe ? styles.myBubble : styles.theirBubble]}>
        {isMultiLine ? (
          // Multi-line: message wraps, time/receipt on separate line
          <>
            <ThemedText style={isMe ? styles.myText : styles.theirText}>
              {item.message}
            </ThemedText>
            <View style={styles.messageFooter}>
              <ThemedText style={[styles.timestamp, isMe ? styles.myTimestamp : styles.theirTimestamp]}>
                {timestamp}
              </ThemedText>
              {isMe && <MessageStatusIndicator status={item.status} />}
            </View>
          </>
        ) : (
          // Single-line: message, time, and receipt on same line (message can wrap naturally)
          <View style={styles.singleLineContainer}>
            <ThemedText style={[isMe ? styles.myText : styles.theirText, styles.singleLineText]}>
              {item.message}
            </ThemedText>
            <View style={styles.inlineFooter}>
              <ThemedText style={[styles.timestamp, isMe ? styles.myTimestamp : styles.theirTimestamp, styles.inlineTimestamp]}>
                {timestamp}
              </ThemedText>
              {isMe && <MessageStatusIndicator status={item.status} />}
            </View>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.messagesContainer}>
      {Platform.OS === 'web' && (
        <Toast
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
        keyExtractor={(item, index) => index.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        onContentSizeChange={(contentWidth, contentHeight) => {
          // Update content height reference
          contentHeightRef.current = contentHeight;
          
          // Only maintain scroll position when loading previous messages
          if (shouldMaintainScrollRef.current) {
            // Don't auto-scroll when maintaining position after loading previous messages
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
        onLayout={() => {
          // No auto-scroll on layout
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
      {/* New messages indicator */}
      {newMessagesCount > 0 && !isAtBottom && (
        <TouchableOpacity
          style={styles.scrollToBottomButton}
          onPress={handleScrollToBottom}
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
    bubble: {
      maxWidth: '85%',
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 18,
      elevation: 1, // Shadow for Android
      shadowColor: '#000', // Shadow for iOS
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
};
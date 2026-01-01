import { useUser } from '@/contexts/user-context';
import { apiClient, MessageResponse } from '@/services/api';
import { websocketClient, WebSocketMessage } from '@/services/websocket';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Vibration } from 'react-native';
import { ChatUser, Message, MessageStatus } from './types';

interface UseMessagesOptions {
  user: ChatUser;
  onNewMessage?: (message: Message) => void;
  onNotification?: (messageText: string, senderName: string) => void;
}

export function useMessages({ user, onNewMessage, onNotification }: UseMessagesOptions) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [hasMorePages, setHasMorePages] = useState(true);
  const { userData } = useUser();

  const isLoadingMoreRef = useRef<boolean>(false);
  const lastLoadTimeRef = useRef<number>(0);
  // HashMap for quick lookup by clientId
  const messagesByClientIdRef = useRef<Map<string, Message>>(new Map());
  // HashMap for quick lookup by message id
  const messagesByIdRef = useRef<Map<number, Message>>(new Map());

  // Play sound for received message
  const playMessageSound = useCallback(() => {
    try {
      if (Platform.OS === 'web') {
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
        Vibration.vibrate(100);
      }
    } catch (error) {
      console.warn('[useMessages] Could not play sound:', error);
    }
  }, []);

  // Fetch history from REST API
  const fetchHistory = useCallback(async () => {
    if (!userData?.user?.id) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      
      const response = await apiClient.getMessages(user.id, {
        page: 0,
        size: 50,
        sort: ['createdTime,desc'],
      });

      const transformedMessages: Message[] = (response.content || []).map((msg: MessageResponse) => {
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
          clientId: msg.clientId,
          status: isFromCurrentUser ? msg.status as MessageStatus : undefined,
        };
      });

      const reversedMessages = transformedMessages.reverse();
      
      // Update hashmap
      messagesByClientIdRef.current.clear();
      messagesByIdRef.current.clear();
      reversedMessages.forEach(msg => {
        if (msg.clientId) {
          messagesByClientIdRef.current.set(msg.clientId, msg);
        }
        messagesByIdRef.current.set(msg.id, msg);
      });
      
      setMessages(reversedMessages);
      
      setCurrentPage(response.number || 0);
      setHasMorePages(!response.last);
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
    if (!userData?.user?.id || isLoadingMoreRef.current || !hasMorePages) return;
    
    const now = Date.now();
    if (now - lastLoadTimeRef.current < 500) return;
    lastLoadTimeRef.current = now;

    try {
      isLoadingMoreRef.current = true;
      setIsLoadingMore(true);
      const nextPage = currentPage + 1;
      
      const response = await apiClient.getMessages(user.id, {
        page: nextPage,
        size: 50,
        sort: ['createdTime,desc'],
      });

      if (response.content && response.content.length > 0) {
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

        const reversedMessages = transformedMessages.reverse();
        
        setMessages((prev) => {
          const combined = [...reversedMessages, ...prev];
          // Use hashmap to filter duplicates efficiently
          const seenIds = new Set<number>();
          const unique: Message[] = [];
          
          for (const msg of combined) {
            if (!seenIds.has(msg.id)) {
              seenIds.add(msg.id);
              unique.push(msg);
              // Update hashmap
              if (msg.clientId) {
                messagesByClientIdRef.current.set(msg.clientId, msg);
              }
              messagesByIdRef.current.set(msg.id, msg);
            }
          }
          
          return unique;
        });
        
        setCurrentPage(response.number || nextPage);
        setHasMorePages(!response.last);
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

  // Add message to list
  const addMessage = useCallback((message: Message) => {
    setMessages((prev) => {
      // Use hashmap for O(1) lookup
      if (messagesByIdRef.current.has(message.id)) return prev;
      
      const currentUserId = userData?.user?.id;
      const isReceivedMessage = currentUserId ? message.senderId !== currentUserId : false;
      
      if (isReceivedMessage) {
        playMessageSound();
        onNotification?.(message.message, user.firstName);
        onNewMessage?.(message);
      }
      
      // Update hashmap
      if (message.clientId) {
        messagesByClientIdRef.current.set(message.clientId, message);
      }
      messagesByIdRef.current.set(message.id, message);
      
      return [...prev, message];
    });
  }, [userData?.user?.id, user.firstName, playMessageSound, onNotification, onNewMessage]);

  // Update message status
  const updateMessageStatus = useCallback((messageId: number, status: MessageStatus) => {
    setMessages((prev) => 
      prev.map(m => m.id === messageId ? { ...m, status } : m)
    );
  }, []);

  // WebSocket subscription
  useEffect(() => {
    fetchHistory();

    if (!userData?.user?.id) {
      return;
    }

    const userId = userData.user.id;
    const destination = `/queue/message/${userId}`;
    let unsubscribe: (() => void) | null = null;

    const setupSubscription = async () => {
      try {
        if (!websocketClient.isConnected()) {
          await websocketClient.waitForConnection(5000);
        }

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
                console.warn('[useMessages] Error parsing createdAt:', error);
                timestamp = Date.now();
              }
            }
            
            const newMessage: Message = {
              id: messageData.id || Date.now(),
              senderId: messageData.userId || messageData.senderId,
              receiverId: messageData.toUserId || messageData.receiverId,
              message: messageData.message,
              timestamp,
              isRead: false,
              messageType: messageData.messageType || 'TEXT',
              status: messageData.status as MessageStatus,
              clientId: messageData.clientId
            };

            console.log('newMessage', newMessage);
            

            setMessages((prev) => {
              // Use hashmap for O(1) lookup by clientId
              if (messageData.clientId) {
                const existingMessage = messagesByClientIdRef.current.get(messageData.clientId);
                if (existingMessage) {
                  // Replace existing message
                  const updated = prev.map(msg => 
                    msg.clientId === messageData.clientId ? newMessage : msg
                  );
                  // Update hashmap
                  messagesByClientIdRef.current.set(messageData.clientId, newMessage);
                  messagesByIdRef.current.set(newMessage.id, newMessage);
                  return updated;
                }
              }
              
              // Use hashmap for O(1) lookup by id
              if (messagesByIdRef.current.has(newMessage.id)) {
                return prev;
              }
              
              const isNewMessage = !messageData.clientId || 
                !messagesByClientIdRef.current.has(messageData.clientId);
              
              const isReceivedMessage = messageData.userId !== userId;
              
              // Update hashmap
              if (newMessage.clientId) {
                messagesByClientIdRef.current.set(newMessage.clientId, newMessage);
              }
              messagesByIdRef.current.set(newMessage.id, newMessage);
              
              const updatedMessages = [...prev, newMessage];
              
              if (isNewMessage && isReceivedMessage) {
                playMessageSound();
                onNotification?.(newMessage.message, user.firstName);
                onNewMessage?.(newMessage);
              }
              
              return updatedMessages;
            });
          } catch (error) {
            console.error('[useMessages] Error processing WebSocket message:', error);
          }
        });
      } catch (error) {
        console.error('[useMessages] Error setting up WebSocket subscription:', error);
      }
    };

    setupSubscription();

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [user.id, userData?.user?.id, fetchHistory, playMessageSound, onNotification, onNewMessage, user.firstName]);

  // Reset when user changes
  useEffect(() => {
    setCurrentPage(0);
    setHasMorePages(true);
    setMessages([]);
    // Clear hashmaps
    messagesByClientIdRef.current.clear();
    messagesByIdRef.current.clear();
  }, [user.id]);

  return {
    messages,
    isLoading,
    isLoadingMore,
    hasMorePages,
    loadPreviousMessages,
    addMessage,
    updateMessageStatus,
  };
}


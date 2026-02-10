import { Client } from '@stomp/stompjs';
import type { IMessage, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import type { Message, MessageStatus } from './api';

// Use relative path by default so WebSocket connects through Vite's proxy.
// This ensures session cookies are sent correctly via ngrok or any reverse proxy.
const WS_URL = import.meta.env.VITE_WS_URL || '/ws/chat';

// Clear auth state and redirect to login page (Auth page is at root /)
function redirectToLogin() {
  // Clear localStorage to prevent redirect loop
  localStorage.removeItem('user');

  if (window.location.pathname !== '/') {
    window.location.href = '/';
  }
}

export interface WebSocketMessage {
  type: 'NEW_MESSAGE' | 'TYPING' | 'READ_RECEIPT' | 'PRESENCE_UPDATE' | 'MESSAGE_STATUS_UPDATE' | 'ERROR';
  payload: unknown;
}

export interface TypingIndicator {
  channelId: number;
  userId: number;
  username: string;
  isTyping: boolean;
}

export interface ReadReceipt {
  channelId: number;
  userId: number;
  lastReadMessageId: number;
}

export interface PresenceUpdate {
  userId: number;
  isOnline: boolean;
}

export interface MessageStatusUpdate {
  messageId: number;
  channelId: number;
  status: MessageStatus;
  userId: number;
  timestamp: string;
}

type MessageHandler = (message: Message) => void;
type TypingHandler = (indicator: TypingIndicator) => void;
type ReadReceiptHandler = (receipt: ReadReceipt) => void;
type PresenceHandler = (update: PresenceUpdate) => void;
type MessageStatusHandler = (update: MessageStatusUpdate) => void;

class WebSocketService {
  private client: Client | null = null;
  private subscriptions: Map<string, StompSubscription> = new Map();
  private messageHandlers: Map<number, MessageHandler[]> = new Map();
  private typingHandlers: Map<number, TypingHandler[]> = new Map();
  private readReceiptHandlers: Map<number, ReadReceiptHandler[]> = new Map();
  private presenceHandlers: Map<number, PresenceHandler[]> = new Map();
  private messageStatusHandlers: MessageStatusHandler[] = [];
  private connected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.connected && this.client?.connected) {
        resolve();
        return;
      }

      this.client = new Client({
        webSocketFactory: () => new SockJS(WS_URL),
        reconnectDelay: 5000,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000,
        onConnect: () => {
          console.log('WebSocket connected');
          this.connected = true;
          this.reconnectAttempts = 0;
          resolve();
        },
        onDisconnect: () => {
          console.log('WebSocket disconnected');
          this.connected = false;
        },
        onStompError: (frame) => {
          console.error('STOMP error:', frame);
          // Check for unauthorized error
          if (frame.headers?.message?.includes('401') || frame.body?.includes('Unauthorized')) {
            redirectToLogin();
          }
          reject(new Error(frame.body));
        },
        onWebSocketError: (event) => {
          console.error('WebSocket error:', event);
          // Check if it's an authentication error (SockJS returns 401 as close event)
          const closeEvent = event as CloseEvent;
          if (closeEvent.code === 1002 || closeEvent.reason?.includes('401')) {
            redirectToLogin();
          }
          if (!this.connected) {
            reject(new Error('WebSocket connection failed'));
          }
        },
        onWebSocketClose: (event) => {
          console.log('WebSocket closed:', event);
          // HTTP 401 often results in immediate close
          if (event.code === 1002 || event.reason?.includes('Unauthorized')) {
            redirectToLogin();
          }
        },
      });

      this.client.activate();
    });
  }

  disconnect(): void {
    if (this.client) {
      this.subscriptions.forEach((sub) => sub.unsubscribe());
      this.subscriptions.clear();
      this.client.deactivate();
      this.client = null;
      this.connected = false;
    }
  }

  isConnected(): boolean {
    return this.connected && !!this.client?.connected;
  }

  subscribeToChannel(channelId: number, onMessage: MessageHandler): void {
    if (!this.client || !this.connected) {
      console.warn('WebSocket not connected');
      return;
    }

    const topic = `/topic/channel.${channelId}`;
    if (!this.subscriptions.has(topic)) {
      const subscription = this.client.subscribe(topic, (message: IMessage) => {
        const wsMessage: WebSocketMessage = JSON.parse(message.body);
        if (wsMessage.type === 'NEW_MESSAGE') {
          const handlers = this.messageHandlers.get(channelId) || [];
          handlers.forEach((handler) => handler(wsMessage.payload as Message));
        }
      });
      this.subscriptions.set(topic, subscription);
    }

    // Add handler
    const handlers = this.messageHandlers.get(channelId) || [];
    handlers.push(onMessage);
    this.messageHandlers.set(channelId, handlers);
  }

  unsubscribeFromChannel(channelId: number): void {
    const topic = `/topic/channel.${channelId}`;
    const subscription = this.subscriptions.get(topic);
    if (subscription) {
      subscription.unsubscribe();
      this.subscriptions.delete(topic);
    }
    this.messageHandlers.delete(channelId);
  }

  subscribeToTyping(channelId: number, onTyping: TypingHandler): void {
    if (!this.client || !this.connected) return;

    const topic = `/topic/channel.${channelId}.typing`;
    if (!this.subscriptions.has(topic)) {
      const subscription = this.client.subscribe(topic, (message: IMessage) => {
        const indicator: TypingIndicator = JSON.parse(message.body);
        const handlers = this.typingHandlers.get(channelId) || [];
        handlers.forEach((handler) => handler(indicator));
      });
      this.subscriptions.set(topic, subscription);
    }

    const handlers = this.typingHandlers.get(channelId) || [];
    handlers.push(onTyping);
    this.typingHandlers.set(channelId, handlers);
  }

  subscribeToWorkspacePresence(workspaceId: number, onPresence: PresenceHandler): void {
    if (!this.client || !this.connected) return;

    const topic = `/topic/workspace.${workspaceId}.presence`;
    if (!this.subscriptions.has(topic)) {
      const subscription = this.client.subscribe(topic, (message: IMessage) => {
        const update: PresenceUpdate = JSON.parse(message.body);
        const handlers = this.presenceHandlers.get(workspaceId) || [];
        handlers.forEach((handler) => handler(update));
      });
      this.subscriptions.set(topic, subscription);
    }

    const handlers = this.presenceHandlers.get(workspaceId) || [];
    handlers.push(onPresence);
    this.presenceHandlers.set(workspaceId, handlers);
  }

  sendMessage(channelId: number, content: string, replyToId?: number, idempotentKey?: string): void {
    if (!this.client || !this.connected) {
      console.warn('WebSocket not connected');
      return;
    }

    const key = idempotentKey || crypto.randomUUID();
    this.client.publish({
      destination: '/app/chat.send',
      body: JSON.stringify({ channelId, content, replyToId, idempotentKey: key }),
    });
  }

  sendTypingIndicator(channelId: number, username: string, isTyping: boolean): void {
    if (!this.client || !this.connected) return;

    this.client.publish({
      destination: `/app/chat.typing.${channelId}`,
      body: JSON.stringify({ channelId, username, isTyping }),
    });
  }

  sendReadReceipt(channelId: number, lastReadMessageId: number): void {
    if (!this.client || !this.connected) return;

    this.client.publish({
      destination: `/app/chat.read.${channelId}`,
      body: JSON.stringify({ channelId, lastReadMessageId }),
    });
  }

  sendHeartbeat(): void {
    if (!this.client || !this.connected) return;

    this.client.publish({
      destination: '/app/presence.heartbeat',
      body: '',
    });
  }

  subscribeToMessageStatus(onStatusUpdate: MessageStatusHandler): void {
    if (!this.client || !this.connected) {
      console.warn('WebSocket not connected');
      return;
    }

    const topic = '/user/queue/message-status';
    if (!this.subscriptions.has(topic)) {
      const subscription = this.client.subscribe(topic, (message: IMessage) => {
        const wsMessage: WebSocketMessage = JSON.parse(message.body);
        if (wsMessage.type === 'MESSAGE_STATUS_UPDATE') {
          this.messageStatusHandlers.forEach((handler) =>
            handler(wsMessage.payload as MessageStatusUpdate)
          );
        }
      });
      this.subscriptions.set(topic, subscription);
    }

    this.messageStatusHandlers.push(onStatusUpdate);
  }

  unsubscribeFromMessageStatus(): void {
    const topic = '/user/queue/message-status';
    const subscription = this.subscriptions.get(topic);
    if (subscription) {
      subscription.unsubscribe();
      this.subscriptions.delete(topic);
    }
    this.messageStatusHandlers = [];
  }
}

// Singleton instance
export const websocketService = new WebSocketService();


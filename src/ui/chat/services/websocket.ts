import { API_BASE_URL } from '@/config/api.config';
import { Client, IMessage, StompSubscription } from '@stomp/stompjs';
import { Platform } from 'react-native';
import { storage } from './storage';

// WebSocket message types
export interface WebSocketMessage {
  type: string;
  payload?: any;
  timestamp?: string;
  messageId?: string;
}

export interface WebSocketError {
  code: number;
  message: string;
  timestamp?: string;
}

export type WebSocketEventType = 
  | 'open'
  | 'close'
  | 'error'
  | 'message'
  | 'reconnect'
  | 'disconnect';

export type WebSocketMessageHandler = (message: WebSocketMessage) => void;
export type WebSocketEventHandler = (event?: any) => void;

// WebSocket Client using STOMP
class WebSocketClient {
  private wsUrl: string;
  private client: Client | null = null;
  private authToken: string | null = null;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private reconnectDelay: number = 1000; // Start with 1 second
  private maxReconnectDelay: number = 30000; // Max 30 seconds
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private isConnecting: boolean = false;
  private isManualClose: boolean = false;
  private onLogoutCallback: (() => Promise<void>) | null = null;
  private messageHandlers: Map<string, WebSocketMessageHandler[]> = new Map();
  private eventHandlers: Map<WebSocketEventType, WebSocketEventHandler[]> = new Map();
  private subscriptions: Map<string, StompSubscription> = new Map();
  private userDestination: string = '/queue/direct'; // Default destination for user messages
  private disconnectResolver: (() => void) | null = null;

  constructor(baseUrl: string = API_BASE_URL) {
    // Convert HTTP URL to WebSocket URL
    // Replace http:// with ws:// and https:// with wss://
    // Backend endpoint: /ws (configured in registerStompEndpoints)
    
    // Handle empty baseUrl (Docker/nginx proxy scenario)
    // In Docker, the frontend is served by nginx which proxies /ws to the backend
    if (!baseUrl || baseUrl === '') {
      // Use current browser location for WebSocket URL
      if (typeof window !== 'undefined') {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        this.wsUrl = `${protocol}//${window.location.host}/ws`;
      } else {
        // Fallback for non-browser environments
        this.wsUrl = 'ws://127.0.0.1:9090/ws';
      }
    } else {
      this.wsUrl = baseUrl.replace(/^https?:\/\//, (match) => {
        return match === 'https://' ? 'wss://' : 'ws://';
      }) + '/ws';
    }
    
    if (__DEV__) {
      console.log(`[WebSocketClient] Initialized with WebSocket URL: ${this.wsUrl}`);
    }
    this.initializeToken();
  }

  private async initializeToken() {
    const token = await storage.getAuthToken();
    if (token) {
      this.authToken = token;
    }
  }

  async setAuthToken(token: string | null) {
    this.authToken = token;
    await storage.setAuthToken(token);
    // If connected, reconnect with new token
    if (this.client && this.client.connected) {
      if (__DEV__) {
        console.log('[WebSocketClient] Token updated, reconnecting...');
      }
      await this.disconnect();
      await this.connect();
    }
  }

  setOnLogoutCallback(callback: (() => Promise<void>) | null) {
    this.onLogoutCallback = callback;
  }

  // Register message handler for specific message types
  onMessage(type: string, handler: WebSocketMessageHandler) {
    if (!this.messageHandlers.has(type)) {
      this.messageHandlers.set(type, []);
    }
    this.messageHandlers.get(type)!.push(handler);

    // Return unsubscribe function
    return () => {
      const handlers = this.messageHandlers.get(type);
      if (handlers) {
        const index = handlers.indexOf(handler);
        if (index > -1) {
          handlers.splice(index, 1);
        }
      }
    };
  }

  // Register event handler
  onEvent(eventType: WebSocketEventType, handler: WebSocketEventHandler) {
    if (!this.eventHandlers.has(eventType)) {
      this.eventHandlers.set(eventType, []);
    }
    this.eventHandlers.get(eventType)!.push(handler);

    // Return unsubscribe function
    return () => {
      const handlers = this.eventHandlers.get(eventType);
      if (handlers) {
        const index = handlers.indexOf(handler);
        if (index > -1) {
          handlers.splice(index, 1);
        }
      }
    };
  }

  private emitEvent(eventType: WebSocketEventType, event?: any) {
    const handlers = this.eventHandlers.get(eventType);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(event);
        } catch (error) {
          console.error(`[WebSocketClient] Error in ${eventType} handler:`, error);
        }
      });
    }
  }

  private handleMessage(message: WebSocketMessage) {
    if (__DEV__) {
      console.log('[WebSocketClient] Received message:', message);
    }

    // Handle specific message types
    const handlers = this.messageHandlers.get(message.type);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(message);
        } catch (error) {
          console.error(`[WebSocketClient] Error in message handler for type ${message.type}:`, error);
        }
      });
    }

    // Also emit generic message event
    this.emitEvent('message', message);
  }

  private getWebSocketUrl(): string {
    // STOMP typically doesn't use query params for auth, but we'll keep it for compatibility
    // Auth is usually done via headers in STOMP CONNECT frame
    return this.wsUrl;
  }

  private setupSubscriptions() {
    if (!this.client || !this.client.connected) {
      return;
    }

    // Subscribe to user-specific destination
    if (!this.subscriptions.has(this.userDestination)) {
      const subscription = this.client.subscribe(this.userDestination, (message: IMessage) => {
        try {
          const body = message.body;
          const parsedMessage: WebSocketMessage = JSON.parse(body);
          
          // Handle pong responses
          if (parsedMessage.type === 'pong') {
            return;
          }

          this.handleMessage(parsedMessage);
        } catch (error) {
          console.error('[WebSocketClient] Error parsing STOMP message:', error);
          this.emitEvent('error', {
            code: -1,
            message: 'Failed to parse STOMP message',
            error,
          });
        }
      });
      this.subscriptions.set(this.userDestination, subscription);
    }

    // Subscribe to online status queue
    const onlineStatusQueue = '/queue/online-status';
    if (!this.subscriptions.has(onlineStatusQueue)) {
      const subscription = this.client.subscribe(onlineStatusQueue, (message: IMessage) => {
        try {
          const body = message.body;
          const parsedMessage: WebSocketMessage = JSON.parse(body);
          this.handleMessage(parsedMessage);
        } catch (error) {
          console.error('[WebSocketClient] Error parsing online-status message:', error);
          this.emitEvent('error', {
            code: -1,
            message: 'Failed to parse online-status message',
            error,
          });
        }
      });
      this.subscriptions.set(onlineStatusQueue, subscription);
    }

    // Subscribe to typing status queue
    const typingStatusQueue = '/queue/typing-status';
    if (!this.subscriptions.has(typingStatusQueue)) {
      const subscription = this.client.subscribe(typingStatusQueue, (message: IMessage) => {
        try {
          const body = message.body;
          const parsedMessage: WebSocketMessage = JSON.parse(body);
          this.handleMessage(parsedMessage);
        } catch (error) {
          console.error('[WebSocketClient] Error parsing typing-status message:', error);
          this.emitEvent('error', {
            code: -1,
            message: 'Failed to parse typing-status message',
            error,
          });
        }
      });
      this.subscriptions.set(typingStatusQueue, subscription);
    }

    // Subscribe to recent status queue
    const recentStatusQueue = '/queue/recent-status';
    if (!this.subscriptions.has(recentStatusQueue)) {
      const subscription = this.client.subscribe(recentStatusQueue, (message: IMessage) => {
        try {
          const body = message.body;
          const parsedMessage: WebSocketMessage = JSON.parse(body);
          this.handleMessage(parsedMessage);
        } catch (error) {
          console.error('[WebSocketClient] Error parsing recent-status message:', error);
          this.emitEvent('error', {
            code: -1,
            message: 'Failed to parse recent-status message',
            error,
          });
        }
      });
      this.subscriptions.set(recentStatusQueue, subscription);
    }

    // Subscribe to general topic if needed
    const generalTopic = '/topic/messages';
    if (!this.subscriptions.has(generalTopic)) {
      const subscription = this.client.subscribe(generalTopic, (message: IMessage) => {
        try {
          const body = message.body;
          const parsedMessage: WebSocketMessage = JSON.parse(body);
          this.handleMessage(parsedMessage);
        } catch (error) {
          console.error('[WebSocketClient] Error parsing STOMP message:', error);
        }
      });
      this.subscriptions.set(generalTopic, subscription);
    }
  }

  async connect(): Promise<void> {
    if (this.isConnecting) {
      if (__DEV__) {
        console.log('[WebSocketClient] Connection already in progress');
      }
      return;
    }

    if (this.client && this.client.connected) {
      if (__DEV__) {
        console.log('[WebSocketClient] Already connected');
      }
      return;
    }

    this.isConnecting = true;
    this.isManualClose = false;

    try {
      // Refresh token before connecting using OAuth2
      try {
        const refreshToken = await storage.getRefreshToken();
        if (refreshToken) {
          if (__DEV__) {
            console.log('[WebSocketClient] Refreshing token before connection using OAuth2...');
          }
          const { refreshOAuthToken } = await import('./oauth');
          const oauthResponse = await refreshOAuthToken(refreshToken);
          await this.setAuthToken(oauthResponse.accessToken);
          if (oauthResponse.refreshToken) {
            await storage.setRefreshToken(oauthResponse.refreshToken);
          }
          if (__DEV__) {
            console.log('[WebSocketClient] OAuth2 token refreshed successfully');
          }
        }
      } catch (refreshError) {
        if (__DEV__) {
          console.error('[WebSocketClient] OAuth2 token refresh failed before connection:', refreshError);
        }
        // If refresh fails, try to continue with existing token
        // The connection will fail if token is invalid, and error handlers will deal with it
      }

      const url = this.getWebSocketUrl();
      if (__DEV__) {
        console.log(`[WebSocketClient] Connecting to: ${url}`);
      }

      const clientConfig: any = {
        brokerURL: url,
        connectHeaders: this.authToken ? {
          Authorization: `Bearer ${this.authToken}`, // Token sent in STOMP CONNECT frame header
        } : {},
        reconnectDelay: this.reconnectDelay,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000,
        debug: (str: string) => {
          if (__DEV__) {
            console.log('[STOMP]', str);
          }
        },
        onConnect: (frame: any) => {
          if (__DEV__) {
            console.log('[WebSocketClient] STOMP Connected', frame);
          }
          this.isConnecting = false;
          this.reconnectAttempts = 0;
          this.reconnectDelay = 1000;
          this.setupSubscriptions();
          this.emitEvent('open', frame);
        },
        onStompError: (frame: any) => {
          console.error('[WebSocketClient] STOMP error:', frame);
          this.isConnecting = false;
          this.emitEvent('error', {
            code: frame.headers['status-code'] || -1,
            message: frame.headers['message'] || 'STOMP connection error',
            frame,
          });
        },
        onWebSocketError: (error: any) => {
          console.error('[WebSocketClient] WebSocket error:', error);
          this.isConnecting = false;
          this.emitEvent('error', {
            code: -1,
            message: 'WebSocket connection error',
            error,
          });
        },
        onDisconnect: (frame: any) => {
          if (__DEV__) {
            console.log('[WebSocketClient] STOMP Disconnected', frame);
          }
          this.isConnecting = false;
          this.subscriptions.clear();
          this.emitEvent('close', frame);

          if (this.isManualClose && this.disconnectResolver) {
            this.disconnectResolver();
            this.disconnectResolver = null;
          }

          if (!this.isManualClose) {
            this.scheduleReconnect();
          }
        }
      };

      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.WebSocket) {
        clientConfig.webSocketFactory = () => {
          return new WebSocket(url);
        };
      }

      this.client = new Client(clientConfig);

      this.client.activate();
    } catch (error) {
      this.isConnecting = false;
      console.error('[WebSocketClient] Connection failed:', error);
      this.emitEvent('error', {
        code: -1,
        message: 'Failed to establish WebSocket connection',
        error,
      });
      throw error;
    }
  }

  private scheduleReconnect() {
    if (this.isManualClose) {
      return;
    }

    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      if (__DEV__) {
        console.error('[WebSocketClient] Max reconnect attempts reached');
      }
      this.emitEvent('error', {
        code: -1,
        message: 'Max reconnect attempts reached',
      });
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(
      this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1),
      this.maxReconnectDelay
    );

    if (__DEV__) {
      console.log(`[WebSocketClient] Scheduling reconnect attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts} in ${delay}ms`);
    }

    this.reconnectTimer = setTimeout(() => {
      if (__DEV__) {
        console.log('[WebSocketClient] Attempting to reconnect...');
      }
      this.emitEvent('reconnect', { attempt: this.reconnectAttempts });
      this.connect().catch(error => {
        console.error('[WebSocketClient] Reconnect failed:', error);
      });
    }, delay);
  }

  async disconnect(): Promise<void> {
    this.isManualClose = true;

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.client) {
      const wasConnected = this.client.connected;
      const clientRef = this.client;
      
      // Unsubscribe from all destinations first
      this.subscriptions.forEach((subscription) => {
        try {
          if (subscription && typeof subscription.unsubscribe === 'function') {
            subscription.unsubscribe();
          }
        } catch (error) {
          if (__DEV__) {
            console.warn('[WebSocketClient] Error unsubscribing:', error);
          }
        }
      });
      this.subscriptions.clear();

      // Deactivate the client and wait for disconnect
      if (wasConnected || this.client.active) {
        try {
          // Create a promise that resolves when disconnect completes
          const disconnectPromise = new Promise<void>((resolve) => {
            this.disconnectResolver = resolve;
            // Set a timeout to ensure we don't wait forever
            setTimeout(() => {
              if (__DEV__) {
                console.warn('[WebSocketClient] Disconnect timeout, forcing close');
              }
              if (this.disconnectResolver === resolve) {
                this.disconnectResolver = null;
              }
              resolve();
            }, 2000); // Max wait 2 seconds
          });

          // Deactivate the client (triggers async disconnect)
          clientRef.deactivate();
          
          // Wait for disconnect to complete
          await disconnectPromise;
        } catch (error) {
          if (__DEV__) {
            console.warn('[WebSocketClient] Error during deactivation:', error);
          }
          // Clear resolver on error
          this.disconnectResolver = null;
          // Force close the underlying WebSocket if still open
          try {
            const ws = (clientRef as any).webSocket;
            if (ws && ws.readyState === WebSocket.OPEN) {
              ws.close();
            }
          } catch (closeError) {
            if (__DEV__) {
              console.warn('[WebSocketClient] Error closing WebSocket:', closeError);
            }
          }
        }
      }
      
      this.client = null;
    }

    if (__DEV__) {
      console.log('[WebSocketClient] Disconnected');
    }
  }

  send(message: WebSocketMessage, destination?: string): void {
    if (!this.client || !this.client.connected) {
      throw new Error('WebSocket is not connected');
    }

    try {
      const messageWithTimestamp = {
        ...message,
        timestamp: message.timestamp || new Date().toISOString(),
      };
      
      // Use provided destination or default to app destination
      // Backend application prefix: /app
      const targetDestination = destination || '/app/message';
      
      this.client.publish({
        destination: targetDestination,
        body: JSON.stringify(messageWithTimestamp),
        headers: this.authToken ? {
          Authorization: `Bearer ${this.authToken}`, // Token sent in message header
        } : {},
      });
      
      if (__DEV__) {
        console.log('[WebSocketClient] Sent message to', targetDestination, ':', messageWithTimestamp);
      }
    } catch (error) {
      console.error('[WebSocketClient] Error sending message:', error);
      throw error;
    }
  }

  isConnected(): boolean {
    return this.client !== null && this.client.connected;
  }

  getReadyState(): number {
    const CONNECTING = 0;
    const OPEN = 1;
    const CLOSED = 3;
    
    if (!this.client) {
      return CLOSED;
    }
    if (this.client.connected) {
      return OPEN;
    }
    if (this.isConnecting) {
      return CONNECTING;
    }
    return CLOSED;
  }

  async waitForConnection(timeout: number = 5000): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.isConnected()) {
        resolve();
        return;
      }

      const timeoutId = setTimeout(() => {
        unsubscribe();
        reject(new Error('Connection timeout'));
      }, timeout);

      const unsubscribe = this.onEvent('open', () => {
        clearTimeout(timeoutId);
        unsubscribe();
        resolve();
      });

      // Try to connect if not already connecting
      if (!this.isConnecting && !this.client) {
        this.connect().catch(reject);
      }
    });
  }

  // Subscribe to a custom destination
  subscribe(destination: string, callback: (message: WebSocketMessage) => void): (() => void) | null {
    if (!this.client || !this.client.connected) {
      if (__DEV__) {
        console.warn('[WebSocketClient] Cannot subscribe: not connected');
      }
      return null;
    }

    // Check if already subscribed
    if (this.subscriptions.has(destination)) {
      if (__DEV__) {
        console.warn(`[WebSocketClient] Already subscribed to ${destination}`);
      }
      // Return unsubscribe function for existing subscription
      const existingSubscription = this.subscriptions.get(destination);
      return () => {
        if (existingSubscription && typeof existingSubscription.unsubscribe === 'function') {
          existingSubscription.unsubscribe();
          this.subscriptions.delete(destination);
        }
      };
    }

    try {
      const subscription = this.client.subscribe(destination, (message: IMessage) => {
        try {
          const body = message.body;
          const parsedMessage = JSON.parse(body);
          callback(parsedMessage as WebSocketMessage);
        } catch (error) {
          console.error(`[WebSocketClient] Error parsing message from ${destination}:`, error);
        }
      });
      
      this.subscriptions.set(destination, subscription);
      
      if (__DEV__) {
        console.log(`[WebSocketClient] Subscribed to ${destination}`);
      }

      // Return unsubscribe function
      return () => {
        try {
          if (subscription && typeof subscription.unsubscribe === 'function') {
            subscription.unsubscribe();
            this.subscriptions.delete(destination);
            if (__DEV__) {
              console.log(`[WebSocketClient] Unsubscribed from ${destination}`);
            }
          }
        } catch (error) {
          console.error(`[WebSocketClient] Error unsubscribing from ${destination}:`, error);
        }
      };
    } catch (error) {
      console.error(`[WebSocketClient] Error subscribing to ${destination}:`, error);
      return null;
    }
  }

  // Clear all handlers
  clearHandlers(): void {
    this.messageHandlers.clear();
    this.eventHandlers.clear();
  }

  async logout() {
    await this.disconnect();
    this.authToken = null;
    this.clearHandlers();
    await storage.clearAll();
  }
}

export const websocketClient = new WebSocketClient();

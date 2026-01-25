import { Client } from "@stomp/stompjs";
import type { IMessage, StompSubscription } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { tokenStorage } from "./apiConfig";
import { BASE_PATH } from "@/generated/runtime";

export type WebSocketStatus = "connecting" | "connected" | "disconnected" | "error";

export interface WebSocketMessage {
  type: string;
  payload: any;
  timestamp?: number;
}

export interface SubscriptionOptions {
  destination: string;
  callback: (message: WebSocketMessage) => void;
  headers?: Record<string, string>;
}

class WebSocketService {
  private client: Client | null = null;
  private subscriptions: Map<string, StompSubscription> = new Map();
  private status: WebSocketStatus = "disconnected";
  private statusListeners: Set<(status: WebSocketStatus) => void> = new Set();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 2000;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private isManualDisconnect = false;

  /**
   * Get the current WebSocket connection status
   */
  getStatus(): WebSocketStatus {
    return this.status;
  }

  /**
   * Subscribe to status changes
   */
  onStatusChange(callback: (status: WebSocketStatus) => void): () => void {
    this.statusListeners.add(callback);
    // Return unsubscribe function
    return () => {
      this.statusListeners.delete(callback);
    };
  }

  /**
   * Update status and notify listeners
   */
  private setStatus(status: WebSocketStatus) {
    if (this.status !== status) {
      this.status = status;
      this.statusListeners.forEach((listener) => listener(status));
    }
  }

  /**
   * Get a valid access token, refreshing if necessary
   */
  private async getValidToken(): Promise<string | null> {
    let token = tokenStorage.getAccessToken();

    // If token is expired or missing, try to refresh it
    if (!token || tokenStorage.isTokenExpired()) {
      const refreshToken = tokenStorage.getRefreshToken();
      if (refreshToken) {
        try {
          const { tokenApi } = await import("./apiConfig");
          const response = await tokenApi.refreshToken({ token: refreshToken });
          if (response.authToken) {
            tokenStorage.setTokens(
              response.authToken,
              response.refreshToken || refreshToken,
              response.expiresAt
            );
            token = response.authToken;
          } else {
            console.error("Failed to refresh token for WebSocket");
            return null;
          }
        } catch (error) {
          console.error("Error refreshing token for WebSocket:", error);
          return null;
        }
      } else {
        return null;
      }
    }

    return token;
  }

  /**
   * Connect to the WebSocket server
   */
  async connect(): Promise<void> {
    if (this.client?.connected) {
      console.log("WebSocket already connected");
      return;
    }

    if (this.client && this.status === "connecting") {
      console.log("WebSocket connection already in progress");
      return;
    }

    const token = await this.getValidToken();
    if (!token) {
      console.error("No valid token available for WebSocket connection");
      this.setStatus("error");
      return;
    }

    this.isManualDisconnect = false;
    this.setStatus("connecting");

    // Convert HTTP URL to WebSocket URL
    const wsUrl = BASE_PATH.replace(/^http/, "ws") + "/ws";

    // Create SockJS connection
    const socket = new SockJS(wsUrl);
    
    // Create STOMP client
    this.client = new Client({
      webSocketFactory: () => socket as any,
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      debug: (str) => {
        // Only log in development
        if (import.meta.env.DEV) {
          console.log("STOMP:", str);
        }
      },
      reconnectDelay: this.reconnectDelay,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        console.log("WebSocket connected");
        this.setStatus("connected");
        this.reconnectAttempts = 0;
        
        // Re-subscribe to all previous subscriptions
        this.resubscribeAll();
      },
      onStompError: (frame) => {
        console.error("STOMP error:", frame);
        this.setStatus("error");
      },
      onWebSocketClose: (event) => {
        console.log("WebSocket closed:", event);
        this.setStatus("disconnected");
        this.subscriptions.clear();
        
        // Attempt to reconnect if not manually disconnected
        if (!this.isManualDisconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.scheduleReconnect();
        } else if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          console.error("Max reconnection attempts reached");
          this.setStatus("error");
        }
      },
      onWebSocketError: (event) => {
        console.error("WebSocket error:", event);
        this.setStatus("error");
      },
    });

    try {
      this.client.activate();
    } catch (error) {
      console.error("Failed to activate WebSocket client:", error);
      this.setStatus("error");
    }
  }

  /**
   * Schedule a reconnection attempt
   */
  private scheduleReconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1); // Exponential backoff

    console.log(`Scheduling reconnection attempt ${this.reconnectAttempts} in ${delay}ms`);

    this.reconnectTimer = setTimeout(() => {
      if (!this.isManualDisconnect && this.status !== "connected") {
        this.connect();
      }
    }, delay);
  }

  /**
   * Re-subscribe to all previous subscriptions after reconnection
   */
  private resubscribeAll() {
    // Note: This would require storing subscription details
    // For now, components should re-subscribe after connection
    console.log("Reconnected - components should re-subscribe");
  }

  /**
   * Disconnect from the WebSocket server
   */
  disconnect(): void {
    this.isManualDisconnect = true;
    
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.client) {
      // Unsubscribe from all subscriptions
      this.subscriptions.forEach((subscription, key) => {
        try {
          subscription.unsubscribe();
        } catch (error) {
          console.error(`Error unsubscribing from ${key}:`, error);
        }
      });
      this.subscriptions.clear();

      // Deactivate client
      if (this.client.connected) {
        this.client.deactivate();
      }
      this.client = null;
    }

    this.setStatus("disconnected");
    this.reconnectAttempts = 0;
  }

  /**
   * Subscribe to a topic or queue
   */
  subscribe(
    destination: string,
    callback: (message: WebSocketMessage) => void,
    headers?: Record<string, string>
  ): string | null {
    if (!this.client?.connected) {
      console.error("WebSocket not connected. Call connect() first.");
      return null;
    }

    const subscriptionId = `${destination}-${Date.now()}`;

    try {
      const subscription = this.client.subscribe(
        destination,
        (message: IMessage) => {
          try {
            const body = message.body ? JSON.parse(message.body) : {};
            const wsMessage: WebSocketMessage = {
              type: message.headers["type"] || "message",
              payload: body,
              timestamp: Date.now(),
            };
            callback(wsMessage);
          } catch (error) {
            console.error("Error parsing WebSocket message:", error);
            // Still call callback with raw message
            callback({
              type: "error",
              payload: { error: "Failed to parse message", raw: message.body },
              timestamp: Date.now(),
            });
          }
        },
        headers
      );

      this.subscriptions.set(subscriptionId, subscription);
      console.log(`Subscribed to ${destination}`);
      return subscriptionId;
    } catch (error) {
      console.error(`Error subscribing to ${destination}:`, error);
      return null;
    }
  }

  /**
   * Unsubscribe from a topic or queue
   */
  unsubscribe(subscriptionId: string): boolean {
    const subscription = this.subscriptions.get(subscriptionId);
    if (subscription) {
      try {
        subscription.unsubscribe();
        this.subscriptions.delete(subscriptionId);
        console.log(`Unsubscribed from ${subscriptionId}`);
        return true;
      } catch (error) {
        console.error(`Error unsubscribing from ${subscriptionId}:`, error);
        return false;
      }
    }
    return false;
  }

  /**
   * Send a message to a destination
   */
  send(destination: string, body: any, headers?: Record<string, string>): boolean {
    if (!this.client?.connected) {
      console.error("WebSocket not connected. Call connect() first.");
      return false;
    }

    try {
      const messageBody = typeof body === "string" ? body : JSON.stringify(body);
      this.client.publish({
        destination,
        body: messageBody,
        headers: headers || {},
      });
      return true;
    } catch (error) {
      console.error(`Error sending message to ${destination}:`, error);
      return false;
    }
  }

  /**
   * Subscribe to user-specific queue (using /user prefix)
   */
  subscribeToUserQueue(
    userId: string | number,
    queueName: string,
    callback: (message: WebSocketMessage) => void
  ): string | null {
    const destination = `/user/${userId}/queue/${queueName}`;
    return this.subscribe(destination, callback);
  }

  /**
   * Subscribe to notifications for the current user
   */
  subscribeToNotifications(
    userId: string | number,
    callback: (message: WebSocketMessage) => void
  ): string | null {
    return this.subscribeToUserQueue(userId, "notifications", callback);
  }

  /**
   * Subscribe to direct messages for the current user
   */
  subscribeToDirectMessages(
    userId: string | number,
    callback: (message: WebSocketMessage) => void
  ): string | null {
    return this.subscribeToUserQueue(userId, "message", callback);
  }

  /**
   * Subscribe to a topic (broadcast messages)
   */
  subscribeToTopic(
    topicName: string,
    callback: (message: WebSocketMessage) => void
  ): string | null {
    const destination = `/topic/${topicName}`;
    return this.subscribe(destination, callback);
  }

  /**
   * Check if WebSocket is connected
   */
  isConnected(): boolean {
    return this.client?.connected ?? false;
  }
}

// Export singleton instance
export const websocketService = new WebSocketService();

// Export the class for testing or custom instances
export { WebSocketService };


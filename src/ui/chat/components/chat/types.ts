// Chat user interface
export interface ChatUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  avatar?: string;
}

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export interface Message {
  id: number;
  senderId: number;
  receiverId: number;
  message: string;
  timestamp: number;
  isRead: boolean;
  messageType: string;
  status?: MessageStatus;
  clientId?: string;
}


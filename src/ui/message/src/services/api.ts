// API Base Configuration
// Use empty string (same-origin) by default so requests go through Vite's proxy.
// This ensures cookies work correctly when accessed via ngrok or any reverse proxy.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || '';

// Types
export interface User {
  id: number;
  email: string | null;
  username: string | null;
  displayName: string;
  createdAt: string;
  profileComplete: boolean;
}

export interface UserPreference {
  id: number;
  darkMode: boolean;
  language: string;
  timezone: string;
  notificationsEnabled: boolean;
  emailNotifications: boolean;
}

export interface UserWithPreferences {
  user: User;
  preferences: UserPreference;
}

export interface Workspace {
  id: number;
  name: string;
  createdById: number;
  createdByName: string;
  createdAt: string;
}

export interface WorkspaceMember {
  id: number;
  userId: number;
  userDisplayName: string;
  userEmail: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
  joinedAt: string;
}

export interface WorkspaceDetail {
  workspace: Workspace;
  members: WorkspaceMember[];
}

export interface Invite {
  id: number;
  workspaceId: number;
  workspaceName: string;
  email: string;
  invitedById: number;
  invitedByName: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CANCELLED';
  expiresAt: string | null;
  createdAt: string;
}

export interface InviteLink {
  id: number;
  workspaceId: number;
  workspaceName: string;
  token: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
  createdById: number;
  createdByName: string;
  maxUses: number | null;
  useCount: number;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface InviteLinkInfo {
  workspaceName: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
  isValid: boolean;
}

export interface JoinViaLinkResponse {
  workspaceId: number;
  workspaceName: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
}

// API Error
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

// Clear auth state and redirect to login page (Auth page is at root /)
function redirectToLogin() {
  // Clear localStorage to prevent redirect loop
  // (Auth page checks localStorage for user and redirects to dashboard if found)
  localStorage.removeItem('user');

  // Avoid redirect loop if already on login page
  if (window.location.pathname !== '/') {
    window.location.href = '/';
  }
}

// Fetch wrapper with credentials
async function fetchApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    // Redirect to login on 401 Unauthorized
    if (response.status === 401) {
      redirectToLogin();
      throw new ApiError(401, 'UNAUTHORIZED', 'Session expired. Please login again.');
    }

    const error = await response.json().catch(() => ({ message: 'An error occurred' }));
    throw new ApiError(response.status, error.code || 'UNKNOWN', error.message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// Auth API Types
export interface AuthResponse {
  id: number;
  email: string;
  displayName: string;
  username: string | null;
  emailVerified: boolean;
  profileComplete: boolean;
}

export interface MessageResponse {
  message: string;
}

// Auth API
export const authApi = {
  logout: async () => {
    // Call backend logout endpoint to invalidate session
    await fetch(`${API_BASE_URL}/logout`, {
      method: 'POST',
      credentials: 'include',
    });
  },

  signup: async (email: string, password: string, displayName: string): Promise<AuthResponse> => {
    const response = await fetch(`${API_BASE_URL}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password, displayName }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Signup failed' }));
      throw new ApiError(response.status, error.code || 'SIGNUP_ERROR', error.message);
    }

    return response.json();
  },

  login: async (email: string, password: string): Promise<AuthResponse> => {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Login failed' }));
      throw new ApiError(response.status, error.code || 'LOGIN_ERROR', error.message);
    }

    return response.json();
  },

  verifyEmail: async (email: string, code: string): Promise<AuthResponse> => {
    const response = await fetch(`${API_BASE_URL}/api/auth/verify-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, code }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Verification failed' }));
      throw new ApiError(response.status, error.code || 'VERIFY_ERROR', error.message);
    }

    return response.json();
  },

  resendVerification: async (email: string): Promise<MessageResponse> => {
    const response = await fetch(`${API_BASE_URL}/api/auth/resend-verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to resend code' }));
      throw new ApiError(response.status, error.code || 'RESEND_ERROR', error.message);
    }

    return response.json();
  },

  forgotPassword: async (email: string): Promise<MessageResponse> => {
    const response = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Request failed' }));
      throw new ApiError(response.status, error.code || 'FORGOT_ERROR', error.message);
    }

    return response.json();
  },

  resetPassword: async (email: string, code: string, newPassword: string): Promise<AuthResponse> => {
    const response = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, code, newPassword }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Reset failed' }));
      throw new ApiError(response.status, error.code || 'RESET_ERROR', error.message);
    }

    return response.json();
  },
};

// User API
export const userApi = {
  getMe: () => fetchApi<UserWithPreferences>('/api/user/me'),

  updateProfile: (displayName: string) =>
    fetchApi<User>('/api/user/profile', {
      method: 'PUT',
      body: JSON.stringify({ displayName }),
    }),

  setUsername: (username: string) =>
    fetchApi<User>('/api/user/username', {
      method: 'PUT',
      body: JSON.stringify({ username }),
    }),

  checkUsernameAvailability: (username: string) =>
    fetchApi<{ username: string; available: boolean }>(`/api/user/username/available?username=${encodeURIComponent(username)}`),

  getPreferences: () => fetchApi<UserPreference>('/api/user/preferences'),

  updatePreferences: (preferences: Partial<UserPreference>) =>
    fetchApi<UserPreference>('/api/user/preferences', {
      method: 'PUT',
      body: JSON.stringify(preferences),
    }),

  setDarkMode: (enabled: boolean) =>
    fetchApi<UserPreference>(`/api/user/preferences/dark-mode?enabled=${enabled}`, {
      method: 'PUT',
    }),
};

// Workspace API
export const workspaceApi = {
  list: () => fetchApi<{ workspaces: Workspace[] }>('/api/workspaces'),
  
  get: (id: number) => fetchApi<WorkspaceDetail>(`/api/workspaces/${id}`),
  
  create: (name: string) =>
    fetchApi<Workspace>('/api/workspaces', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  
  update: (id: number, name: string) =>
    fetchApi<Workspace>(`/api/workspaces/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name }),
    }),
  
  delete: (id: number) =>
    fetchApi<void>(`/api/workspaces/${id}`, { method: 'DELETE' }),
  
  getMembers: (id: number) => fetchApi<WorkspaceMember[]>(`/api/workspaces/${id}/members`),
  
  addMember: (workspaceId: number, userId: number, role?: string) =>
    fetchApi<WorkspaceMember>(`/api/workspaces/${workspaceId}/members`, {
      method: 'POST',
      body: JSON.stringify({ userId, role }),
    }),
  
  updateMemberRole: (workspaceId: number, userId: number, role: string) =>
    fetchApi<WorkspaceMember>(`/api/workspaces/${workspaceId}/members/${userId}`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    }),
  
  removeMember: (workspaceId: number, userId: number) =>
    fetchApi<void>(`/api/workspaces/${workspaceId}/members/${userId}`, { method: 'DELETE' }),
};

// Invite API
export const inviteApi = {
  createInvite: (workspaceId: number, email: string, expiresInDays?: number) =>
    fetchApi<Invite>(`/api/workspaces/${workspaceId}/invites`, {
      method: 'POST',
      body: JSON.stringify({ email, expiresInDays }),
    }),
  
  getWorkspaceInvites: (workspaceId: number) =>
    fetchApi<{ invites: Invite[] }>(`/api/workspaces/${workspaceId}/invites`),
  
  getPendingInvites: () => fetchApi<{ pendingInvites: Invite[] }>('/api/invites/pending'),
  
  accept: (inviteId: number) =>
    fetchApi<Invite>(`/api/invites/${inviteId}/accept`, { method: 'POST' }),
  
  reject: (inviteId: number) =>
    fetchApi<Invite>(`/api/invites/${inviteId}/reject`, { method: 'POST' }),
  
  cancel: (inviteId: number) =>
    fetchApi<void>(`/api/invites/${inviteId}`, { method: 'DELETE' }),
  
  resend: (inviteId: number, expiresInDays?: number) =>
    fetchApi<Invite>(`/api/invites/${inviteId}/resend${expiresInDays ? `?expiresInDays=${expiresInDays}` : ''}`, {
      method: 'POST',
    }),
};

// Invite Link API (token-based invites)
export const inviteLinkApi = {
  create: (workspaceId: number, role?: 'OWNER' | 'ADMIN' | 'MEMBER', maxUses?: number, expiresInDays?: number) =>
    fetchApi<InviteLink>(`/api/workspaces/${workspaceId}/invite-links`, {
      method: 'POST',
      body: JSON.stringify({ role, maxUses, expiresInDays }),
    }),

  getWorkspaceLinks: (workspaceId: number) =>
    fetchApi<{ inviteLinks: InviteLink[] }>(`/api/workspaces/${workspaceId}/invite-links`),

  getInfo: (token: string) =>
    fetchApi<InviteLinkInfo>(`/api/invite-links/${token}`),

  join: (token: string) =>
    fetchApi<JoinViaLinkResponse>(`/api/invite-links/${token}/join`, { method: 'POST' }),

  deactivate: (linkId: number) =>
    fetchApi<InviteLink>(`/api/invite-links/${linkId}/deactivate`, { method: 'PATCH' }),

  delete: (linkId: number) =>
    fetchApi<void>(`/api/invite-links/${linkId}`, { method: 'DELETE' }),
};

// Chat Types
export interface ChannelMemberInfo {
  userId: number;
  displayName: string;
  username: string | null;
  isOnline: boolean;
  lastSeen: string | null;
}

export interface Channel {
  id: number;
  workspaceId: number;
  name: string;
  type: 'DM' | 'GROUP' | 'PUBLIC';
  createdAt: string;
  lastMessageAt: string | null;
  lastMessageContent: string | null;
  lastMessageSenderName: string | null;
  unreadCount: number;
  members: ChannelMemberInfo[];
}

export type MessageStatus = 'SENT' | 'DELIVERED' | 'READ';

export interface Attachment {
  id: number;
  url: string;
  thumbnailUrl?: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  isImage: boolean;
  isVideo: boolean;
  isAudio: boolean;
  uploadedAt: string;
}

export interface Message {
  id: number;
  channelId: number;
  senderId: number;
  senderName: string;
  senderUsername: string | null;
  content: string;
  sentAt: string;
  replyToId: number | null;
  replyToContent: string | null;
  status: MessageStatus;
  attachments?: Attachment[];
}

export interface MessageListResponse {
  messages: Message[];
  hasMore: boolean;
}

export interface RecentChatsResponse {
  channels: Channel[];
}

// Generate a UUID for idempotent message sending
export const generateIdempotentKey = (): string => {
  return crypto.randomUUID();
};

// Chat API
export const chatApi = {
  sendMessage: (channelId: number, content: string, replyToId?: number, idempotentKey?: string) =>
    fetchApi<Message>('/api/chat/messages', {
      method: 'POST',
      body: JSON.stringify({
        channelId,
        content,
        replyToId,
        idempotentKey: idempotentKey || generateIdempotentKey()
      }),
    }),

  getMessages: (channelId: number, page = 0, size = 50) =>
    fetchApi<MessageListResponse>(`/api/chat/channels/${channelId}/messages?page=${page}&size=${size}`),

  getRecentChats: (workspaceId: number) =>
    fetchApi<RecentChatsResponse>(`/api/chat/workspaces/${workspaceId}/recent`),

  getChannel: (channelId: number) =>
    fetchApi<Channel>(`/api/chat/channels/${channelId}`),

  getOrCreateDM: (workspaceId: number, otherUserId: number) =>
    fetchApi<Channel>('/api/chat/dm', {
      method: 'POST',
      body: JSON.stringify({ workspaceId, otherUserId }),
    }),

  markAsRead: (channelId: number, lastReadMessageId?: number) =>
    fetchApi<void>(`/api/chat/channels/${channelId}/read${lastReadMessageId ? `?lastReadMessageId=${lastReadMessageId}` : ''}`, {
      method: 'POST',
    }),

  markMessagesAsRead: (channelId: number, messageIds: number[]) =>
    fetchApi<void>('/api/chat/messages/read', {
      method: 'POST',
      body: JSON.stringify({ channelId, messageIds }),
    }),

  searchMessages: (workspaceId: number, query: string, page = 0, size = 20, channelId?: number) =>
    fetchApi<SearchMessagesResponse>(
      `/api/chat/search?workspaceId=${workspaceId}&query=${encodeURIComponent(query)}&page=${page}&size=${size}${channelId ? `&channelId=${channelId}` : ''}`
    ),
};

// Search types
export interface SearchResultItem {
  id: number;
  channelId: number;
  channelName: string;
  channelType: 'DM' | 'GROUP' | 'PUBLIC';
  senderId: number;
  senderName: string;
  senderUsername: string | null;
  content: string;
  highlightedContent: string;
  sentAt: string;
}

export interface SearchMessagesResponse {
  results: SearchResultItem[];
  totalCount: number;
  page: number;
  size: number;
  hasMore: boolean;
}

// Attachment API
export interface UploadAttachmentResponse {
  id: number;
  url: string;
  thumbnailUrl?: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export const attachmentApi = {
  uploadAttachment: async (messageId: number, file: File): Promise<UploadAttachmentResponse> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/api/attachments/upload/${messageId}`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Upload failed' }));
      throw new ApiError(response.status, error.code || 'UPLOAD_ERROR', error.message);
    }

    return response.json();
  },

  getAttachmentUrl: (attachmentId: number) => `${API_BASE_URL}/api/attachments/${attachmentId}`,

  getThumbnailUrl: (attachmentId: number) => `${API_BASE_URL}/api/attachments/${attachmentId}/thumbnail`,
};

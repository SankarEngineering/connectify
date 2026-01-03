import { API_BASE_URL } from '@/config/api.config';
import { refreshOAuthToken } from './oauth';
import { storage } from './storage';

// Types based on OpenAPI spec
export interface UserCreationRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface UserCreationResponse {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  createdTime: string;
}

export interface UserLoginRequest {
  email: string;
  password: string;
}

export interface UserLoginResponse {
  authToken: string;
  refreshToken: string;
  expiresAt: string;
}

export interface OrgCreationRequest {
  name: string;
  organizationEntity?: OrganizationEntity;
}

export interface OrganizationEntity {
  id?: number;
  createdTime?: string;
  updatedTime?: string;
  name: string;
  type?: OrganizationType;
  createdBy?: UserEntity;
  users?: OrganizationUserEntity[];
}

export type OrganizationType =
  | 'IT'
  | 'COMMERCE'
  | 'FOOD_BUSINESS'
  | 'EDUCATION'
  | 'HEALTHCARE'
  | 'MANUFACTURING'
  | 'FINANCE'
  | 'HOSPITALITY'
  | 'TRANSPORT'
  | 'REAL_ESTATE'
  | 'RETAIL'
  | 'CONSULTING'
  | 'GOVERNMENT'
  | 'NON_PROFIT'
  | 'ENERGY'
  | 'ENTERTAINMENT'
  | 'AGRICULTURE'
  | 'TELECOMMUNICATION'
  | 'PHARMACEUTICAL'
  | 'CONSTRUCTION';

export interface UserEntity {
  id: number;
  createdTime?: string;
  updatedTime?: string;
  firstName: string;
  lastName: string;
  email: string;
  password_hash?: string;
  active?: boolean;
}

export interface OrganizationUserEntity {
  id: number;
  createdTime?: string;
  updatedTime?: string;
  organization?: OrganizationEntity;
  user?: UserEntity;
  role?: 'SUPER_ADMIN' | 'ADMIN' | 'MEMBER';
}

export interface OrganizationUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  password?: string;
  isOnline?: boolean;
}

export interface PaginatedResponse<T> {
  content: T[];
  empty: boolean;
  first: boolean;
  last: boolean;
  number: number;
  numberOfElements: number;
  pageable: {
    offset: number;
    pageNumber: number;
    pageSize: number;
    paged: boolean;
    sort: {
      empty: boolean;
      sorted: boolean;
      unsorted: boolean;
    };
    unpaged: boolean;
  };
  size: number;
  sort: {
    empty: boolean;
    sorted: boolean;
    unsorted: boolean;
  };
  totalElements: number;
  totalPages: number;
}

export interface Pageable {
  page?: number;
  size?: number;
  sort?: string[];
}

export interface UserMeResponse {
  user: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    createdTime: string;
  };
  orgName?: string;
  orgId?: number;
  orgType?: OrganizationType;
  role?: 'SUPER_ADMIN' | 'ADMIN' | 'MEMBER';
}

export interface CreateOrgRequest {
  name: string;
  orgType: OrganizationType;
}

export interface MessageResponse {
  id: number;
  userId: number;
  toUserId: number;
  message: string;
  clientId: string;
  status:string,
  createdAt: string;
}

export interface MessagesPageable {
  page?: number;
  size?: number;
  sort?: string[];
}

// API Client
class ApiClient {
  private baseUrl: string;
  private authToken: string | null = null;
  private onLogoutCallback: (() => Promise<void>) | null = null;
  private isRefreshing: boolean = false;
  private refreshPromise: Promise<void> | null = null;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
    if (__DEV__) {
      console.log(`[ApiClient] Initialized with base URL: ${this.baseUrl}`);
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
  }

  setOnLogoutCallback(callback: (() => Promise<void>) | null) {
    this.onLogoutCallback = callback;
  }

  private async handleTokenRefresh(): Promise<void> {
    // If already refreshing, wait for the existing refresh to complete
    if (this.isRefreshing && this.refreshPromise) {
      return this.refreshPromise;
    }

    this.isRefreshing = true;
    this.refreshPromise = (async () => {
      try {
        const refreshToken = await storage.getRefreshToken();
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        // Use OAuth2 token refresh
        const oauthResponse = await refreshOAuthToken(refreshToken);
        await this.setAuthToken(oauthResponse.accessToken);
        if (oauthResponse.refreshToken) {
          await storage.setRefreshToken(oauthResponse.refreshToken);
        }
        if (__DEV__) {
          console.log('[ApiClient] OAuth2 token refreshed successfully');
        }
      } catch (error: any) {
        // Refresh token is expired or invalid
        if (__DEV__) {
          console.error('[ApiClient] OAuth2 token refresh failed:', error);
        }
        // Clear tokens and logout via callback (which handles storage clearing and state updates)
        if (this.onLogoutCallback) {
          await this.onLogoutCallback();
        } else {
          // Fallback if no callback is set
          await this.logout();
        }
        throw error;
      } finally {
        this.isRefreshing = false;
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    retryCount: number = 0
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);

      // Handle 401 Unauthorized - try to refresh token using OAuth2
      if (response.status === 401 && retryCount === 0) {
        // Skip refresh for OAuth endpoints to avoid infinite loops
        if (endpoint === '/oauth2/authorize' || endpoint === '/oauth2/token') {
          const error = await response.json().catch(() => ({ message: response.statusText }));
          throw new Error(error.message || `HTTP error! status: ${response.status}`);
        }

        if (__DEV__) {
          console.log('[ApiClient] Received 401, attempting token refresh...');
        }

        try {
          // Attempt to refresh the token
          await this.handleTokenRefresh();
          
          // Retry the original request with the new token
          return this.request<T>(endpoint, options, retryCount + 1);
        } catch (refreshError) {
          // Refresh failed, user will be logged out
          const error = await response.json().catch(() => ({ message: response.statusText }));
          throw new Error(error.message || `HTTP error! status: ${response.status}`);
        }
      }

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(error.message || `HTTP error! status: ${response.status}`);
      }

      return response.json();
    } catch (error: any) {
      clearTimeout(timeoutId);
      
      // Handle timeout
      if (error.name === 'AbortError') {
        console.error(`[ApiClient] Request timed out to: ${url}`);
        throw new Error(`Request timed out. Please check your network connection and make sure the server at ${this.baseUrl} is reachable.`);
      }
      
      // Provide helpful error messages for connection issues
      if (error.message?.includes('Network request failed') || error.message?.includes('Failed to fetch')) {
        console.error(`[ApiClient] Connection failed to: ${url}`);
        console.error(`[ApiClient] Make sure:`);
        console.error(`  1. Backend server is running on ${this.baseUrl}`);
        console.error(`  2. Mobile device and computer are on the same network`);
        console.error(`  3. Backend is accessible from your network (not just 127.0.0.1)`);
        throw new Error(`Cannot connect to server at ${this.baseUrl}. Check your network connection and API configuration.`);
      }
      throw error;
    }
  }

  // User Management
  async signup(data: UserCreationRequest): Promise<UserCreationResponse> {
    return this.request<UserCreationResponse>('/api/user/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async login(data: UserLoginRequest): Promise<UserLoginResponse> {
    const response = await this.request<UserLoginResponse>('/api/user/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (response.authToken) {
      await this.setAuthToken(response.authToken);
      await storage.setRefreshToken(response.refreshToken);
    }
    return response;
  }

  // User Management
  async getUserMe(): Promise<UserMeResponse> {
    return this.request<UserMeResponse>('/api/user/me', {
      method: 'GET',
    });
  }

  // Organization Management
  async createOrganization(data: CreateOrgRequest): Promise<any> {
    return this.request('/api/organization', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getOrganizationByUser(userId: number): Promise<any> {
    return this.request(`/organization/${userId}`, {
      method: 'GET',
    });
  }

  async getOrganizationUsers(params: Pageable): Promise<any> {
    const queryParams = new URLSearchParams();
    if (params.page !== undefined) queryParams.append('page', params.page.toString());
    if (params.size !== undefined) queryParams.append('size', params.size.toString());
    if (params.sort) {
      params.sort.forEach(s => queryParams.append('sort', s));
    }
    queryParams.append('pageable', 'true');
    
    return this.request(`/organization/users?${queryParams.toString()}`, {
      method: 'GET',
    });
  }

  async getOrganizationUsersList(params: { page?: number; size?: number; userSearchQuery?: string }): Promise<PaginatedResponse<OrganizationUser>> {
    const queryParams = new URLSearchParams();
    if (params.page !== undefined) queryParams.append('page', params.page.toString());
    if (params.size !== undefined) queryParams.append('size', params.size.toString());
    if (params.userSearchQuery !== undefined) queryParams.append('search', params.userSearchQuery);
    
    return this.request<PaginatedResponse<OrganizationUser>>(`/api/organization/users?${queryParams.toString()}`, {
      method: 'GET',
    });
  }

  async createOrganizationUser(data: UserCreationRequest): Promise<UserCreationResponse> {
    return this.request<UserCreationResponse>('/api/organization/users', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async sendMessage(data: { message: string; userId: number ;clientId: string}): Promise<any> {
    return this.request('/api/message/send', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getMessages(userId: number, params: MessagesPageable = {}): Promise<PaginatedResponse<MessageResponse>> {
    const queryParams = new URLSearchParams();
    // userId is both in path and query parameter per API spec
    queryParams.append('userId', userId.toString());
    
    // Add pageable parameters
    if (params.page !== undefined) {
      queryParams.append('page', params.page.toString());
    }
    if (params.size !== undefined) {
      queryParams.append('size', params.size.toString());
    }
    if (params.sort) {
      params.sort.forEach(s => queryParams.append('sort', s));
    }
    
    return this.request<PaginatedResponse<MessageResponse>>(`/api/message/${userId}?${queryParams.toString()}`, {
      method: 'GET',
    });
  }

  async addOrgUser(userId: number): Promise<any> {
    return this.request(`/organization/users/${userId}`, {
      method: 'POST',
    });
  }

  async removeOrgUser(userId: number): Promise<any> {
    return this.request(`/organization/users/${userId}`, {
      method: 'DELETE',
    });
  }

  // Token Management - OAuth2 refresh is handled via refreshOAuthToken in oauth.ts
  // This method is kept for backward compatibility but redirects to OAuth refresh
  async refreshToken(token: string): Promise<UserLoginResponse> {
    // Use OAuth2 refresh token endpoint
    const oauthResponse = await refreshOAuthToken(token);
    
    return {
      authToken: oauthResponse.accessToken,
      refreshToken: oauthResponse.refreshToken || token,
      expiresAt: oauthResponse.expiresIn 
        ? new Date(Date.now() + oauthResponse.expiresIn * 1000).toISOString()
        : new Date().toISOString(),
    };
  }

  async logout() {
    this.authToken = null;
    await storage.clearAll();
  }

  // Demo
  async sayHello(): Promise<string> {
    return this.request<string>('/api/demo/hello', {
      method: 'GET',
    });
  }
}

export const apiClient = new ApiClient();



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

// API Client
class ApiClient {
  private baseUrl: string;
  private authToken: string | null = null;

  constructor(baseUrl: string = "https://9090-cs-273963910134-default.cs-asia-southeast1-cash.cloudshell.dev") {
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

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(error.message || `HTTP error! status: ${response.status}`);
      }

      return response.json();
    } catch (error: any) {
      // Provide helpful error messages for connection issues
      if (error.message?.includes('Network request failed') || error.message?.includes('Failed to fetch')) {
        console.error(`[ApiClient] Connection failed to: ${url}`);
        console.error(`[ApiClient] Make sure:`);
        console.error(`  1. Backend server is running on ${this.baseUrl}`);
        console.error(`  2. Mobile device and computer are on the same network`);
        console.error(`  3. Backend is accessible from your network (not just localhost)`);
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

  // Token Management
  async refreshToken(token: string): Promise<UserLoginResponse> {
    const response = await this.request<UserLoginResponse>(`/api/token/refresh?token=${encodeURIComponent(token)}`, {
      method: 'GET',
    });
    if (response.authToken) {
      await this.setAuthToken(response.authToken);
      await storage.setRefreshToken(response.refreshToken);
    }
    return response;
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


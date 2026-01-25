import {
  BASE_PATH,
  Configuration,
  DemoControllerApi,
  OrgControllerApi,
  TokenControllerApi,
  UserManagementApi,
} from "../generated";
import type { Middleware, ResponseContext, RequestContext, FetchParams } from "../generated/runtime";

// Token storage keys
const ACCESS_TOKEN_KEY = "token";
const REFRESH_TOKEN_KEY = "refreshToken";
const EXPIRES_AT_KEY = "expiresAt";

// Token storage utilities
export const tokenStorage = {
  getAccessToken: (): string | null => localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: (): string | null => localStorage.getItem(REFRESH_TOKEN_KEY),
  getExpiresAt: (): Date | null => {
    const expiresAt = localStorage.getItem(EXPIRES_AT_KEY);
    return expiresAt ? new Date(expiresAt) : null;
  },
  setTokens: (accessToken: string, refreshToken: string, expiresAt?: Date) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    if (expiresAt) {
      localStorage.setItem(EXPIRES_AT_KEY, expiresAt.toISOString());
    }
  },
  clearTokens: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(EXPIRES_AT_KEY);
  },
  isTokenExpired: (): boolean => {
    const expiresAt = tokenStorage.getExpiresAt();
    if (!expiresAt) return true;
    // Add 30 second buffer before actual expiry
    return new Date() >= new Date(expiresAt.getTime() - 30000);
  },
};

// Flag to prevent multiple simultaneous refresh attempts
let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

// Refresh token logic
async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) {
    return null;
  }

  try {
    // Use a basic config without auth for the refresh call
    const refreshApi = new TokenControllerApi(new Configuration());
    const response = await refreshApi.refreshToken({ token: refreshToken });

    if (response.authToken && response.refreshToken) {
      tokenStorage.setTokens(
        response.authToken,
        response.refreshToken,
        response.expiresAt
      );
      return response.authToken;
    }
    return null;
  } catch (error) {
    console.error("Token refresh failed:", error);
    tokenStorage.clearTokens();
    // Redirect to auth page
    if (window.location.pathname !== "/auth") {
      window.location.href = "/auth";
    }
    return null;
  }
}

// Middleware to handle 401 responses and refresh token
const authMiddleware: Middleware = {
  pre: async (context: RequestContext): Promise<FetchParams | void> => {
    // Check if token is expired before making request
    if (tokenStorage.isTokenExpired() && tokenStorage.getRefreshToken()) {
      if (!isRefreshing) {
        isRefreshing = true;
        refreshPromise = refreshAccessToken();
      }
      const newToken = await refreshPromise;
      isRefreshing = false;
      refreshPromise = null;
      
      // Update the Authorization header if we got a new token
      if (newToken) {
        const headers = new Headers(context.init.headers);
        headers.set("Authorization", `Bearer ${newToken}`);
        return { 
          url: context.url, 
          init: { ...context.init, headers } 
        };
      }
    }
    return { url: context.url, init: context.init };
  },
  post: async (context: ResponseContext): Promise<Response | void> => {
    // Handle 401 Unauthorized - token might have been invalidated
    if (context.response.status === 401) {
      const refreshToken = tokenStorage.getRefreshToken();
      if (refreshToken && !isRefreshing) {
        isRefreshing = true;
        refreshPromise = refreshAccessToken();
        const newToken = await refreshPromise;
        isRefreshing = false;
        refreshPromise = null;

        if (newToken) {
          // Retry the original request with the new token
          const headers = new Headers(context.init.headers);
          headers.set("Authorization", `Bearer ${newToken}`);
          const newInit = {
            ...context.init,
            headers: headers,
          };
          return fetch(context.url, newInit);
        } else {
          // Refresh failed, clear tokens and return 401
          tokenStorage.clearTokens();
        }
      }
    }
    return context.response;
  },
};

// Create the shared configuration with dynamic token getter
const apiConfiguration = new Configuration({
  // Dynamic access token - always reads the latest from storage
  accessToken: async () => {
    const token = tokenStorage.getAccessToken();
    return token || "";
  },
  middleware: [authMiddleware],
});

// Export pre-configured API instances
export const demoApi = new DemoControllerApi(apiConfiguration);
export const orgApi = new OrgControllerApi(apiConfiguration);
export const tokenApi = new TokenControllerApi(apiConfiguration);
export const userManagementApi = new UserManagementApi(apiConfiguration);

// Export configuration for any additional APIs
export { apiConfiguration };






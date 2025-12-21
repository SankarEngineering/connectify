// Simple in-memory storage (can be replaced with AsyncStorage or SecureStore for persistence)
let authToken: string | null = null;
let refreshToken: string | null = null;

export const storage = {
  async getAuthToken(): Promise<string | null> {
    // Try localStorage for web, fallback to in-memory
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        return window.localStorage.getItem('@auth_token');
      } catch (error) {
        console.error('Error getting auth token from localStorage:', error);
      }
    }
    return authToken;
  },

  async setAuthToken(token: string | null): Promise<void> {
    authToken = token;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        if (token) {
          window.localStorage.setItem('@auth_token', token);
        } else {
          window.localStorage.removeItem('@auth_token');
        }
      } catch (error) {
        console.error('Error setting auth token in localStorage:', error);
      }
    }
  },

  async getRefreshToken(): Promise<string | null> {
    // Try localStorage for web, fallback to in-memory
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        return window.localStorage.getItem('@refresh_token');
      } catch (error) {
        console.error('Error getting refresh token from localStorage:', error);
      }
    }
    return refreshToken;
  },

  async setRefreshToken(token: string | null): Promise<void> {
    refreshToken = token;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        if (token) {
          window.localStorage.setItem('@refresh_token', token);
        } else {
          window.localStorage.removeItem('@refresh_token');
        }
      } catch (error) {
        console.error('Error setting refresh token in localStorage:', error);
      }
    }
  },

  async clearAll(): Promise<void> {
    authToken = null;
    refreshToken = null;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem('@auth_token');
        window.localStorage.removeItem('@refresh_token');
      } catch (error) {
        console.error('Error clearing localStorage:', error);
      }
    }
  },
};


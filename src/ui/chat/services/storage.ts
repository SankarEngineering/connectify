import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const AUTH_TOKEN_KEY = '@auth_token';
const REFRESH_TOKEN_KEY = '@refresh_token';

// In-memory fallback for web (when localStorage is not available)
let memoryAuthToken: string | null = null;
let memoryRefreshToken: string | null = null;

const isWeb = Platform.OS === 'web';

export const storage = {
  async getAuthToken(): Promise<string | null> {
    try {
      if (isWeb) {
        // Use localStorage for web
        if (typeof window !== 'undefined' && window.localStorage) {
          return window.localStorage.getItem(AUTH_TOKEN_KEY);
        }
        return memoryAuthToken;
      }
      // Use AsyncStorage for mobile (iOS/Android)
      return await AsyncStorage.getItem(AUTH_TOKEN_KEY);
    } catch (error) {
      console.error('Error getting auth token:', error);
      return memoryAuthToken;
    }
  },

  async setAuthToken(token: string | null): Promise<void> {
    memoryAuthToken = token;
    try {
      if (isWeb) {
        // Use localStorage for web
        if (typeof window !== 'undefined' && window.localStorage) {
          if (token) {
            window.localStorage.setItem(AUTH_TOKEN_KEY, token);
          } else {
            window.localStorage.removeItem(AUTH_TOKEN_KEY);
          }
        }
      } else {
        // Use AsyncStorage for mobile (iOS/Android)
        if (token) {
          await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
        } else {
          await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
        }
      }
    } catch (error) {
      console.error('Error setting auth token:', error);
    }
  },

  async getRefreshToken(): Promise<string | null> {
    try {
      if (isWeb) {
        // Use localStorage for web
        if (typeof window !== 'undefined' && window.localStorage) {
          return window.localStorage.getItem(REFRESH_TOKEN_KEY);
        }
        return memoryRefreshToken;
      }
      // Use AsyncStorage for mobile (iOS/Android)
      return await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
    } catch (error) {
      console.error('Error getting refresh token:', error);
      return memoryRefreshToken;
    }
  },

  async setRefreshToken(token: string | null): Promise<void> {
    memoryRefreshToken = token;
    try {
      if (isWeb) {
        // Use localStorage for web
        if (typeof window !== 'undefined' && window.localStorage) {
          if (token) {
            window.localStorage.setItem(REFRESH_TOKEN_KEY, token);
          } else {
            window.localStorage.removeItem(REFRESH_TOKEN_KEY);
          }
        }
      } else {
        // Use AsyncStorage for mobile (iOS/Android)
        if (token) {
          await AsyncStorage.setItem(REFRESH_TOKEN_KEY, token);
        } else {
          await AsyncStorage.removeItem(REFRESH_TOKEN_KEY);
        }
      }
    } catch (error) {
      console.error('Error setting refresh token:', error);
    }
  },

  async clearAll(): Promise<void> {
    memoryAuthToken = null;
    memoryRefreshToken = null;
    try {
      if (isWeb) {
        // Use localStorage for web
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.removeItem(AUTH_TOKEN_KEY);
          window.localStorage.removeItem(REFRESH_TOKEN_KEY);
        }
      } else {
        // Use AsyncStorage for mobile (iOS/Android)
        await AsyncStorage.multiRemove([AUTH_TOKEN_KEY, REFRESH_TOKEN_KEY]);
      }
    } catch (error) {
      console.error('Error clearing storage:', error);
    }
  },

  // Generic storage methods for OAuth state and other temporary data
  async getItem(key: string): Promise<string | null> {
    try {
      if (isWeb) {
        if (typeof window !== 'undefined' && window.localStorage) {
          return window.localStorage.getItem(key);
        }
        return null;
      }
      return await AsyncStorage.getItem(key);
    } catch (error) {
      console.error(`Error getting item ${key}:`, error);
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    try {
      if (isWeb) {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(key, value);
        }
      } else {
        await AsyncStorage.setItem(key, value);
      }
    } catch (error) {
      console.error(`Error setting item ${key}:`, error);
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      if (isWeb) {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.removeItem(key);
        }
      } else {
        await AsyncStorage.removeItem(key);
      }
    } catch (error) {
      console.error(`Error removing item ${key}:`, error);
    }
  },
};

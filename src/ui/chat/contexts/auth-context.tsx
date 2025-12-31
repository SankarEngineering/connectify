import { apiClient } from '@/services/api';
import { storage } from '@/services/storage';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, refreshToken: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const checkAuth = async () => {
    setIsLoading(true);
    try {
      const token = await storage.getAuthToken();
      if (token) {
        await apiClient.setAuthToken(token);
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error('Error checking auth:', error);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (token: string, refreshToken: string) => {
    await storage.setAuthToken(token);
    await storage.setRefreshToken(refreshToken);
    await apiClient.setAuthToken(token);
    setIsAuthenticated(true);
  };

  const logout = async () => {
    await apiClient.logout();
    setIsAuthenticated(false);
  };

  useEffect(() => {
    // Set the logout callback so API client can trigger logout on refresh failure
    // This callback directly clears tokens and updates state to avoid issues with UserProvider unmounting
    apiClient.setOnLogoutCallback(async () => {
      // Clear tokens directly without calling logout() to avoid re-render issues
      await storage.clearAll();
      apiClient.setAuthToken(null);
      // Defer state update using requestAnimationFrame to ensure it happens after current render cycle
      // This prevents "useUser must be used within a UserProvider" errors during unmount
      if (typeof requestAnimationFrame !== 'undefined') {
        requestAnimationFrame(() => {
          setIsAuthenticated(false);
        });
      } else {
        // Fallback for environments without requestAnimationFrame
        setTimeout(() => {
          setIsAuthenticated(false);
        }, 0);
      }
    });
    
    checkAuth();
  }, []);

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, login, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}


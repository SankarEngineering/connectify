import { useAuth } from '@/contexts/auth-context';
import { apiClient, UserMeResponse } from '@/services/api';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';

interface UserContextType {
  userData: UserMeResponse | null;
  isLoading: boolean;
  hasOrganization: boolean;
  refreshUserData: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [userData, setUserData] = useState<UserMeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { isAuthenticated } = useAuth();

  const refreshUserData = async () => {
    if (!isAuthenticated) {
      setUserData(null);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    try {
      const data = await apiClient.getUserMe();
      setUserData(data);
    } catch (error) {
      console.error('Error fetching user data:', error);
      setUserData(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      refreshUserData();
    } else {
      // Clear user data when not authenticated
      setUserData(null);
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const hasOrganization = !!(userData?.orgId && userData?.orgName);

  return (
    <UserContext.Provider value={{ userData, isLoading, hasOrganization, refreshUserData }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}


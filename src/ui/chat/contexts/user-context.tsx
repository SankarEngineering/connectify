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

  const refreshUserData = async () => {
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
    refreshUserData();
  }, []);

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


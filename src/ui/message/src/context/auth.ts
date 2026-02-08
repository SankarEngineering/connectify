import { createContext, useContext } from "react";

export interface UserPreference {
  id: number;
  darkMode: boolean;
  language: string;
  timezone: string;
  notificationsEnabled: boolean;
  emailNotifications: boolean;
}

export interface User {
  id: number;
  email: string | null;
  username: string | null;
  displayName: string;
  createdAt?: string;
  profileComplete: boolean;
  preferences?: UserPreference;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (userData: User) => void;
  logout: () => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
  updatePreferences: (preferences: UserPreference) => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

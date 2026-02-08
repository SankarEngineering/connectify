import { useState, type ReactNode } from "react";
import { AuthContext, type User, type UserPreference } from "./auth";
import { authApi } from "@/services/api";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window === "undefined") return null;
    const savedUser = localStorage.getItem("user");
    if (!savedUser) return null;
    try {
      return JSON.parse(savedUser) as User;
    } catch (error) {
      console.error("Failed to parse user session", error);
      return null;
    }
  });
  const loading = false;

  const login = (userData: User) => {
    setUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));
  };

  const logout = async () => {
    try {
      // Call backend to invalidate session
      await authApi.logout();
    } catch (error) {
      console.error("Backend logout failed:", error);
    }
    // Always clear local state
    setUser(null);
    localStorage.removeItem("user");
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));
    }
  };

  const updatePreferences = (preferences: UserPreference) => {
    if (user) {
      const updatedUser = { ...user, preferences };
      setUser(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, updateUser, updatePreferences }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

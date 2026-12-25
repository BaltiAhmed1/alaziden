import React, { createContext, useContext, useEffect, useState } from "react";
import { useVerifyToken, getVerifyTokenQueryKey } from "@workspace/api-client-react";

interface AuthContextType {
  token: string | null;
  admin: { id: number; username: string } | null;
  login: (token: string, admin: { id: number; username: string }) => void;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(localStorage.getItem("admin_token"));
  const [admin, setAdmin] = useState<{ id: number; username: string } | null>(null);

  const { data: verifyData, isLoading, isError } = useVerifyToken({
    query: {
      queryKey: getVerifyTokenQueryKey(),
      enabled: !!token,
      retry: false,
    },
    request: {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    }
  });

  useEffect(() => {
    if (verifyData && verifyData.valid) {
      setAdmin(verifyData.admin);
    } else if (isError || (verifyData && !verifyData.valid)) {
      setToken(null);
      setAdmin(null);
      localStorage.removeItem("admin_token");
    }
  }, [verifyData, isError]);

  const login = (newToken: string, newAdmin: { id: number; username: string }) => {
    localStorage.setItem("admin_token", newToken);
    setToken(newToken);
    setAdmin(newAdmin);
  };

  const logout = () => {
    localStorage.removeItem("admin_token");
    setToken(null);
    setAdmin(null);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        admin,
        login,
        logout,
        isAuthenticated: !!token && !!admin,
        isLoading: !!token && isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

import apiClient from "../lib/apiClient";
import { createContext, useEffect, useState, type ReactNode } from "react";
import type { AuthContextType, AuthUser, UserRole } from "../types";

export const AuthContext = createContext<AuthContextType | null>(null);

const TOKEN_KEY = "access_token";

interface TokenResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

interface AuthProviderProps {
  children: ReactNode;
}

export default function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore session from stored token on mount by fetching /auth/me
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }
    apiClient
      .get<AuthUser>("/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setUser(res.data);
      })
      .catch(() => {
        // Token expired or invalid — clear stale session
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem("pg_user_id");
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const storeSession = (data: TokenResponse): void => {
    localStorage.setItem(TOKEN_KEY, data.access_token);
    // Keep pg_user_id for backward-compat with existing pages
    localStorage.setItem("pg_user_id", String(data.user.id));
    setUser(data.user);
  };

  const login = async (email: string, password: string): Promise<void> => {
    setLoading(true);
    try {
      const res = await apiClient.post<TokenResponse>("/auth/login", {
        email,
        password,
      });
      storeSession(res.data);
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (
    name: string,
    email: string,
    password: string,
    role: UserRole,
    phoneNumber?: string
  ): Promise<void> => {
    await apiClient.post("/auth/register", {
      name,
      email,
      password,
      role,
      phone_number: phoneNumber || undefined,
    });
    // Registration no longer auto-logs in — user must verify email first
  };

  const logout = (): void => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem("pg_user_id");
    setUser(null);
  };

  const authInfo: AuthContextType = {
    user,
    loading,
    login,
    signUp,
    logout,
  };

  return (
    <AuthContext.Provider value={authInfo}>{children}</AuthContext.Provider>
  );
}


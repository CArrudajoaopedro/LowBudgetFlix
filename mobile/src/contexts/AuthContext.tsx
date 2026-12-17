import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, apiRequest, setOnUnauthorized } from "../services/api";
import { getToken, removeToken, saveToken } from "../services/auth.service";
import type { User } from "../types";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  initializationError: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  retryInitialization: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [initializationError, setInitializationError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    setOnUnauthorized(() => {
      setUser(null);
      setToken(null);
    });
  }, []);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      setIsLoading(true);
      setInitializationError(null);
      try {
        const storedToken = await getToken();
        if (!storedToken) {
          if (active) setIsLoading(false);
          return;
        }

        const currentUser = await apiRequest<User>("/api/usuarios/me", {}, storedToken);
        if (active) {
          setToken(storedToken);
          setUser(currentUser);
        }
      } catch (error) {
        if (active && !(error instanceof ApiError && error.status === 401)) {
          setInitializationError(error instanceof Error ? error.message : "Não foi possível restaurar sua sessão.");
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void restoreSession();
    return () => {
      active = false;
    };
  }, [retryCount]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await apiRequest<{ token: string }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, senha: password }),
    });

    await saveToken(result.token);
    try {
      const currentUser = await apiRequest<User>("/api/usuarios/me", {}, result.token);
      setToken(result.token);
      setUser(currentUser);
    } catch (error) {
      await removeToken();
      throw error;
    }
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    await apiRequest<User>("/api/usuarios/comum", {
      method: "POST",
      body: JSON.stringify({ nome: name, email, senha: password }),
    });
  }, []);

  const logout = useCallback(async () => {
    await removeToken();
    setToken(null);
    setUser(null);
  }, []);

  const retryInitialization = useCallback(() => setRetryCount((count) => count + 1), []);
  const value = useMemo<AuthContextValue>(() => ({
    user,
    token,
    isAuthenticated: user !== null,
    isLoading,
    initializationError,
    login,
    register,
    logout,
    retryInitialization,
  }), [user, token, isLoading, initializationError, login, register, logout, retryInitialization]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  return context;
}

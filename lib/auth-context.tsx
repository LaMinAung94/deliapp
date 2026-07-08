import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiLogin, apiGetMe, tokenStorage, resetApiClient } from '@/lib/api-client';
import type { UserProfile, LoginRequest } from '@/shared/types';

interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  serverUrl: string;
}

interface AuthContextValue extends AuthState {
  login: (serverUrl: string, credentials: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    serverUrl: '',
  });

  useEffect(() => {
    (async () => {
      try {
        const token = await tokenStorage.getAccessToken();
        const savedUrl = await tokenStorage.getBaseUrl();
        if (token && savedUrl) {
          resetApiClient(`${savedUrl}/api/v1`);
          const user = await apiGetMe();
          setState({ user, isAuthenticated: true, isLoading: false, serverUrl: savedUrl });
        } else {
          setState((s) => ({ ...s, isLoading: false }));
        }
      } catch {
        await tokenStorage.clearTokens();
        setState((s) => ({ ...s, isLoading: false }));
      }
    })();
  }, []);

  const login = useCallback(async (serverUrl: string, credentials: LoginRequest) => {
    const cleanUrl = serverUrl.replace(/\/+$/, '');
    const tokens = await apiLogin(cleanUrl, credentials);
    await tokenStorage.saveTokens(tokens.access_token, tokens.refresh_token);
    await tokenStorage.saveBaseUrl(cleanUrl);
    resetApiClient(`${cleanUrl}/api/v1`);
    const user = await apiGetMe();
    setState({ user, isAuthenticated: true, isLoading: false, serverUrl: cleanUrl });
  }, []);

  const logout = useCallback(async () => {
    await tokenStorage.clearTokens();
    setState({ user: null, isAuthenticated: false, isLoading: false, serverUrl: '' });
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const user = await apiGetMe();
      setState((s) => ({ ...s, user }));
    } catch {
      // silently fail
    }
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext must be used inside AuthProvider');
  return ctx;
}

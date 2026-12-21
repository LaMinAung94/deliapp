import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiLogin, apiGetMe, tokenStorage, resetApiClient } from '@/lib/api-client';
import type { UserProfile, LoginRequest } from '@/shared/types';
import { normalizeOdooRoot } from '@/lib/odoo-api-utils';
import { useQueryClient } from '@tanstack/react-query';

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
  const queryClient = useQueryClient();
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
          const rootUrl = normalizeOdooRoot(savedUrl);
          resetApiClient(rootUrl);
          const user = await apiGetMe();
          setState({ user, isAuthenticated: true, isLoading: false, serverUrl: rootUrl });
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
    const cleanUrl = normalizeOdooRoot(serverUrl);
    const tokens = await apiLogin(cleanUrl, credentials);
    await tokenStorage.saveTokens(tokens.access_token, tokens.refresh_token);
    await tokenStorage.saveBaseUrl(cleanUrl);
    resetApiClient(cleanUrl);
    const user = await apiGetMe();
    await queryClient.cancelQueries();
    queryClient.clear();
    setState({ user, isAuthenticated: true, isLoading: false, serverUrl: cleanUrl });
  }, [queryClient]);

  const logout = useCallback(async () => {
    await tokenStorage.clearTokens();
    await queryClient.cancelQueries();
    queryClient.clear();
    setState({ user: null, isAuthenticated: false, isLoading: false, serverUrl: '' });
  }, [queryClient]);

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

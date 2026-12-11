import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, tokenStorage } from '../lib/api';
import type { AuthResponse, User } from '../lib/types';

interface AuthContextValue {
  token: string | null;
  user: User | undefined;
  loadingUser: boolean;
  signIn: (response: AuthResponse) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => tokenStorage.get());

  const { data: user, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: async () => (await api.get<User>('/auth/me')).data,
    enabled: !!token,
    staleTime: Infinity,
  });

  const signIn = useCallback(
    (response: AuthResponse) => {
      tokenStorage.set(response.token);
      queryClient.clear();
      queryClient.setQueryData(['me'], response.user);
      setToken(response.token);
    },
    [queryClient],
  );

  const signOut = useCallback(() => {
    tokenStorage.clear();
    queryClient.clear();
    setToken(null);
  }, [queryClient]);

  const value = useMemo(
    () => ({ token, user, loadingUser: !!token && isLoading, signIn, signOut }),
    [token, user, isLoading, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return context;
}

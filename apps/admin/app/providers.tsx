'use client';

import { Toaster, setOnUnauthenticated, tokenStore } from '@repo/shared';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useAtomValue, useSetAtom } from 'jotai';
import { useEffect, useState } from 'react';
import { accessTokenAtom } from './store/auth';

function AuthInitializer() {
  const token = useAtomValue(accessTokenAtom);
  const setAccessToken = useSetAtom(accessTokenAtom);
  const queryClient = useQueryClient();

  useEffect(() => {
    tokenStore.set(token);
  }, [token]);

  useEffect(() => {
    setOnUnauthenticated(() => {
      setAccessToken(null);
      queryClient.setQueryData(['user'], null);
      queryClient.removeQueries({ queryKey: ['user'] });
    });
  }, [queryClient, setAccessToken]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  tokenStore.configure({
    storageKey: 'admin_at',
    refreshFlagKey: 'admin_has_rt',
    refreshFlagCookieName: 'admin_has_rt',
    authContext: 'admin',
  });

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthInitializer />
      {children}
      <Toaster position="top-right" />
    </QueryClientProvider>
  );
}

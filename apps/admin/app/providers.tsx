/* eslint-disable react-hooks/exhaustive-deps */
'use client';

import { Toaster, setOnUnauthenticated, tokenStore } from '@repo/shared';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useSetAtom } from 'jotai';
import { useEffect, useState } from 'react';
import { accessTokenAtom } from './store/auth';
import { UnsavedChangesProvider } from './components/layout/unsaved-changes-provider';

function AuthInitializer() {
  const setAccessToken = useSetAtom(accessTokenAtom);
  const queryClient = useQueryClient();

  useEffect(() => {
    const handler = () => {
      setAccessToken(null);
      tokenStore.clear();
      queryClient.removeQueries({ queryKey: ['user'] });
    };

    setOnUnauthenticated(handler);
  }, []);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => {
    tokenStore.configure({
      storageKey: 'admin_at',
      refreshFlagKey: 'admin_has_rt',
      refreshFlagCookieName: 'admin_has_rt',
      authContext: 'admin',
    });

    return new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 60 * 1000, // 1 minute
          retry: 1,
          refetchOnWindowFocus: false,
        },
      },
    });
  });

  return (
    <QueryClientProvider client={queryClient}>
      <AuthInitializer />
      <UnsavedChangesProvider>{children}</UnsavedChangesProvider>
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  );
}

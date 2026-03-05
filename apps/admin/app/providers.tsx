'use client';

import { Toaster, tokenStore } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import { useEffect, useState } from 'react';
import { accessTokenAtom } from './store/auth';

function AuthInitializer() {
  const token = useAtomValue(accessTokenAtom);

  useEffect(() => {
    if (token) {
      tokenStore.set(token);
    } else {
      tokenStore.clear();
    }
  }, [token]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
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

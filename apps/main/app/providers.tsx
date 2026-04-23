'use client';

import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { AuthDialog } from '@/app/components/auth/AuthDialog';
import ScrollToTopButton from '@/app/components/layout/ScrollToTopButton';
import { setOnUnauthenticated, Toaster, tokenStore } from '@repo/shared';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import TopLoadingBar from '@/app/components/ui/TopLoadingBar';
import { useAuth } from './hooks/useAuth';

function AuthInitializer() {
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const { getProfile } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    setOnUnauthenticated(() => {
      logout();
      queryClient.clear();
      router.replace('/login');
    });

    if (user && user.role !== 'USER') {
      tokenStore.clear();
      logout();
      queryClient.clear();
      router.replace('/login');
      return;
    }

    const hasAccessToken = !!tokenStore.get();
    const hasRefreshToken = tokenStore.hasRefreshToken();

    if (user && !hasAccessToken && !hasRefreshToken) {
      logout();
      queryClient.clear();
      router.replace('/login');
      return;
    }

    if (!hasAccessToken && !hasRefreshToken) {
      return;
    }

    // Initial profile fetch to rehydrate session
    getProfile().catch(() => {
      // If fails, session is likely dead, http interceptor handles signout if 401
    });
  }, [logout, router, getProfile, queryClient, user]);

  return null;
}

export default function Providers({ children }: { children: React.ReactNode }) {
  tokenStore.configure({
    storageKey: 'client_at',
    refreshFlagKey: 'client_has_rt',
    refreshFlagCookieName: 'client_has_rt',
    authContext: 'client',
  });

  // Tạo QueryClient một lần duy nhất
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // Dữ liệu cũ sau 1 phút
            retry: 1, // Thử lại 1 lần nếu lỗi
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <TopLoadingBar />
      <AuthInitializer />
      <AuthDialog />
      {children}
      <ScrollToTopButton />
      <Toaster />
    </QueryClientProvider>
  );
}

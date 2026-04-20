'use client';

import { AuthDialog } from '@/app/components/auth/AuthDialog';
import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { setOnUnauthenticated, Toaster, tokenStore } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useAuth } from './hooks/useAuth';

function AuthInitializer() {
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const { getProfile } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user && user.role !== 'USER') {
      tokenStore.clear();
      logout();
      return;
    }

    if (!tokenStore.get() && !tokenStore.hasRefreshToken()) {
      return;
    }

    // Initial profile fetch to rehydrate session
    getProfile().catch(() => {
      // If fails, session is likely dead, http interceptor handles signout if 401
    });

    setOnUnauthenticated(() => {
      logout();
    });
  }, [logout, router, getProfile, user]);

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
      <AuthInitializer />
      <AuthDialog />
      {children}
      <Toaster />
    </QueryClientProvider>
  );
}

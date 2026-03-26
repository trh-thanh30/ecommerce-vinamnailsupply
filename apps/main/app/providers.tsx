'use client';

import { AuthDialog } from '@/app/components/auth/AuthDialog';
import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { setOnUnauthenticated, Toaster } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useAuth } from './hooks/useAuth';

function AuthInitializer() {
  const logout = useAuthStore((state) => state.logout);
  const { getProfile } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Initial profile fetch to rehydrate session
    getProfile().catch(() => {
      // If fails, session is likely dead, http interceptor handles signout if 401
    });

    setOnUnauthenticated(() => {
      logout();
      router.push('/login');
    });
  }, [logout, router, getProfile]);

  return null;
}

export default function Providers({ children }: { children: React.ReactNode }) {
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

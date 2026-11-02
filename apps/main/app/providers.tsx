/* eslint-disable react-hooks/exhaustive-deps */
'use client';
import { useAuthStore, User } from '@/app/(shop)/store/useAuthStore';
import ScrollToTopButton from '@/app/components/layout/ScrollToTopButton';
import { CookieConsent } from '@/app/components/ui/CookieConsent';
import { http, setOnUnauthenticated, Toaster, tokenStore } from '@repo/shared';
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

const AuthDialog = dynamic(
  () => import('@/app/components/auth/AuthDialog').then((module) => module.AuthDialog),
  { ssr: false },
);

const PROFILE_REFETCH_INTERVAL_MS = 60 * 1000;

function LazyAuthDialog() {
  const showAuthModal = useAuthStore((state) => state.showAuthModal);

  return showAuthModal ? <AuthDialog /> : null;
}

function AuthInitializer() {
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);
  const currentUser = useAuthStore((s) => s.user);
  const router = useRouter();
  const queryClient = useQueryClient();
  const previousTierRef = useRef<User['customer_tier'] | null>(currentUser?.customer_tier ?? null);

  useEffect(() => {
    setOnUnauthenticated(() => {
      tokenStore.clear();
      logout();
      queryClient.clear();
      router.replace('/login');
    });
  }, []);

  const hasSession = tokenStore.hasRefreshToken();

  const { data: profile } = useQuery({
    queryKey: ['client-user-profile'],
    queryFn: async () => {
      const res = await http.get<{ data: User }>('/auth/me');
      return res.data.data;
    },
    enabled: hasSession,
    retry: false,
    staleTime: 30 * 1000,
    refetchInterval: hasSession ? PROFILE_REFETCH_INTERVAL_MS : false,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
  });

  useEffect(() => {
    if (!profile) return;

    const previousTier = previousTierRef.current;
    setUser(profile);
    previousTierRef.current = profile.customer_tier;

    if (previousTier && previousTier !== profile.customer_tier) {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'homepage'] });
    }
  }, [profile, queryClient, setUser]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const shouldHideCookieConsent = [
    '/contact',
    '/shipping',
    '/terms',
    '/privacy',
    '/cookies',
    '/faqs',
  ].includes(pathname);

  const [queryClient] = useState(() => {
    tokenStore.configure({
      storageKey: 'client_at',
      refreshFlagKey: 'client_has_rt',
      refreshFlagCookieName: 'client_has_rt',
      authContext: 'client',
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
      <LazyAuthDialog />
      {children}
      <ScrollToTopButton />
      {!shouldHideCookieConsent && <CookieConsent />}
      <Toaster
        closeButton
        richColors
        position="bottom-right"
        toastOptions={{
          duration: 2500,
        }}
      />
    </QueryClientProvider>
  );
}

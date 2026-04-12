'use client';

import { useAuth } from '@/app/features/auth/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useMounted } from '@/app/hooks/use-mounted';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const mounted = useMounted();

  useEffect(() => {
    if (!mounted) return;
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated, router, mounted]);

  if (!mounted) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center gap-4 bg-background">
        <div className="relative flex items-center justify-center">
          <div className="h-20 w-20 rounded-full border-t-2 border-b-2 border-primary animate-spin"></div>
          <Loader2 className="h-10 w-10 absolute text-primary" />
        </div>
        <div className="flex flex-col items-center gap-1">
          <h2 className="text-xl font-semibold tracking-tight">Securing your session</h2>
          <p className="text-sm text-muted-foreground animate-pulse">
            Verifying credentials and preparing dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}

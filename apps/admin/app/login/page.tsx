'use client';
import { useAuth } from '@/app/features/auth/hooks/use-auth';
import { useMounted } from '@/app/hooks/use-mounted';
import { LoginView } from '@/app/views';
import { Button } from '@repo/ui/button';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function LoginPage() {
  const { isAuthenticated, isLoading, isAuthServiceUnavailable, authError, retryAuthCheck } =
    useAuth();
  const router = useRouter();

  const mounted = useMounted();

  useEffect(() => {
    if (!mounted) return;
    if (isAuthServiceUnavailable) return;
    if (isAuthenticated && !isLoading) {
      router.push('/');
    }
  }, [isAuthenticated, isLoading, isAuthServiceUnavailable, router, mounted]);

  if (!mounted || isLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center gap-4 bg-background">
        <div className="relative flex items-center justify-center">
          <Loader2 className="h-15 w-15 text-primary animate-spin" />
        </div>

        <div className="flex flex-col items-center gap-1">
          <h2 className="text-xl font-semibold tracking-tight">Securing your session</h2>
          <p className="text-sm text-muted-foreground animate-pulse">
            Verifying credentials and preparing dashboard....
          </p>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return null;
  }

  if (isAuthServiceUnavailable) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <div className="flex max-w-md flex-col items-center gap-2">
          <h2 className="text-xl font-semibold tracking-tight">Cannot reach the API</h2>
          <p className="text-sm text-muted-foreground">
            {authError?.message || 'The authentication service is unavailable.'}
          </p>
        </div>
        <Button type="button" onClick={() => retryAuthCheck()}>
          Try again
        </Button>
      </div>
    );
  }

  return <LoginView />;
}

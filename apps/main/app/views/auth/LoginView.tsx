'use client';
import { useAuth } from '@/app/hooks/useAuth';
import { LoginInput, loginSchema } from '@/app/schema/auth.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
// import { useRouter } from 'next/navigation';
import { VerifyAccountDialog } from './VerifyAccountDialog';

interface LoginViewProps {
  onSwitchToRegister?: () => void;
  isModal?: boolean;
}

export function LoginView({ onSwitchToRegister, isModal }: LoginViewProps) {
  const { login, isLoginLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showVerifyDialog, setShowVerifyDialog] = useState(false);
  const toast = useToast();
  // const router = useRouter();

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginInput) => {
    try {
      const result = await login(data);
      if (result?.user?.username) {
        toast.success(`Welcome back, ${result.user.username}!`);
      } else {
        toast.success('Welcome back!');
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Login failed. Please check your credentials.';
      toast.error(message);
    }
  };

  return (
    <div className="w-full animate-in fade-in slide-in-from-bottom-2 duration-500">
      <Card className="w-full border-pink-100/50 backdrop-blur-sm bg-white/95 shadow-sm">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center text-zinc-800">Sign In</CardTitle>
          <CardDescription className="text-center">
            Enter your email and password to sign in !
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-zinc-700">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="name@example.com"
                aria-invalid={!!errors.email}
                {...register('email')}
                className={`focus-visible:border-primary-400 focus-visible:ring-primary-400/30 border-primary-100 ${errors.email ? 'border-red-500' : ''}`}
              />
              {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" title="Password" className="text-zinc-700">
                  Password
                </Label>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  aria-invalid={!!errors.password}
                  {...register('password')}
                  className={`pr-10 focus-visible:border-primary-400 focus-visible:ring-primary-400/30 border-primary-100 ${errors.password ? 'border-red-500' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-500">{errors.password.message}</p>}
              <div className="flex items-center justify-between gap-3 mt-3.5">
                <button
                  type="button"
                  onClick={() => setShowVerifyDialog(true)}
                  className="text-xs sm:text-sm font-medium text-pink-600 hover:text-pink-700 hover:underline cursor-pointer"
                >
                  Verify account?
                </button>
                <Link
                  href="/forgot-password"
                  className="text-xs sm:text-sm font-medium text-pink-600 hover:text-pink-700 hover:underline"
                >
                  Forgot password ?
                </Link>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <Button
              type="submit"
              disabled={isLoginLoading}
              className="w-full cursor-pointer bg-primary-500 hover:bg-primary-600 text-white transition-colors h-10 text-sm"
            >
              {isLoginLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in…
                </>
              ) : (
                'Sign In'
              )}
            </Button>
            <div className="text-center text-sm text-zinc-600">
              Don&apos;t have an account ?{' '}
              {isModal && onSwitchToRegister ? (
                <button
                  type="button"
                  onClick={onSwitchToRegister}
                  className="font-semibold text-pink-600 hover:text-pink-700 hover:underline bg-transparent border-none p-0 cursor-pointer"
                >
                  Sign up now !
                </button>
              ) : (
                <Link
                  href="/register"
                  className="font-semibold text-pink-600 hover:text-pink-700 hover:underline"
                >
                  Sign up now !
                </Link>
              )}
            </div>
          </CardFooter>
        </form>
      </Card>

      <VerifyAccountDialog
        isOpen={showVerifyDialog}
        onOpenChange={setShowVerifyDialog}
        initialEmail={getValues('email')}
      />
    </div>
  );
}

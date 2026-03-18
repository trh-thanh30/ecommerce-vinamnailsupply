'use client';
import React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { useToast } from '@repo/shared';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@repo/ui/card';
import { loginSchema, LoginInput } from '@/app/schema/auth.schema';
import { useAuth } from '@/app/hooks/useAuth';

export function LoginView() {
  const { login, isLoginLoading } = useAuth();
  const toast = useToast();

  const {
    register,
    handleSubmit,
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
      // Bắt lỗi và hiện Toast thủ công để đảm bảo 100% hiện ra
      const message =
        error instanceof Error ? error.message : 'Login failed. Please check your credentials.';
      toast.error(message);
      // Không ném lỗi ra ngoài nữa để tránh màn hình đỏ Next.js
    }
  };

  return (
    <div className="container mx-auto flex items-center justify-center min-h-[calc(100vh-400px)] py-12 px-4">
      <Card className="w-full max-w-md shadow-lg border-pink-200">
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
                {...register('email')}
                className={`focus-visible:border-pink-500 focus-visible:ring-pink-500/30 ${errors.email ? 'border-red-500' : ''}`}
              />
              {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" title="Password" className="text-zinc-700">
                  Password
                </Label>
                <Link
                  href="/forgot-password"
                  className="text-sm font-medium text-pink-600 hover:text-pink-700 hover:underline"
                >
                  Forgot password ?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                {...register('password')}
                className={`focus-visible:border-pink-500 focus-visible:ring-pink-500/30 ${errors.password ? 'border-red-500' : ''}`}
              />
              {errors.password && <p className="text-xs text-red-500">{errors.password.message}</p>}
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <Button
              type="submit"
              disabled={isLoginLoading}
              className="w-full bg-pink-600 hover:bg-pink-700 text-white transition-colors h-11"
            >
              {isLoginLoading ? 'Signing in...' : 'Sign In'}
            </Button>
            <div className="text-center text-sm text-zinc-600">
              Don&apos;t have an account ?{' '}
              <Link
                href="/register"
                className="font-semibold text-pink-600 hover:text-pink-700 hover:underline"
              >
                Sign up now !
              </Link>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}

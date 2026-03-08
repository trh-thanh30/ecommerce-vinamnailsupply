'use client';

import React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@repo/ui/card';
import { ChevronLeft } from 'lucide-react';
import { forgotPasswordSchema, ForgotPasswordInput } from '../../schema/auth.schema';
import { useAuth } from '../../hooks/useAuth';

export function ForgotPasswordView() {
  const { forgotPassword, isLoading, error: authError } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordInput) => {
    await forgotPassword(data);
  };

  return (
    <div className="container mx-auto flex items-center justify-center min-h-[calc(100vh-400px)] py-12 px-4">
      <Card className="w-full max-w-md shadow-lg border-pink-200">
        <CardHeader className="space-y-1">
          <div className="flex items-center mb-2">
            <Link
              href="/login"
              className="text-sm text-zinc-500 hover:text-pink-600 flex items-center gap-1 transition-colors group"
            >
              <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
              Back to Sign In
            </Link>
          </div>
          <CardTitle className="text-2xl font-bold text-center text-zinc-800">
            Forgot Password ?
          </CardTitle>
          <CardDescription className="text-center text-zinc-500">
            Enter your email to reset your password !
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            {authError && (
              <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md border border-red-100">
                {authError}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-zinc-700">
                Email Address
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
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-pink-600 hover:bg-pink-700 text-white transition-colors h-11"
            >
              {isLoading ? 'Sending Request...' : 'Send Request'}
            </Button>
            <div className="text-center text-sm text-zinc-600">
              Still having trouble?{' '}
              <Link
                href="/contact"
                className="font-semibold text-pink-600 hover:text-pink-700 hover:underline"
              >
                Contact Support
              </Link>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}

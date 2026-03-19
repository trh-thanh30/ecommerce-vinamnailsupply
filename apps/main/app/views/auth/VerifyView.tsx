'use client';

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSearchParams } from 'next/navigation';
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
import { verifySchema, VerifyInput } from '@/app/schema/auth.schema';
import { useAuth } from '@/app/hooks/useAuth';
import { useToast } from '@repo/shared';

export function VerifyView() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('sessionId') || '';
  const { verify, isVerifyLoading } = useAuth();
  const toast = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<VerifyInput>({
    resolver: zodResolver(verifySchema),
  });

  const onSubmit = async (data: VerifyInput) => {
    if (!sessionId) {
      toast.error('Verification session expired. Please register again.');
      return;
    }
    try {
      await verify({ ...data, sessionId });
      toast.success('Account verified successfully!');
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Verification failed. Please try again.';
      toast.error(message);
    }
  };

  return (
    <div className="container mx-auto flex items-center justify-center min-h-[calc(100vh-400px)] py-12 px-4">
      <Card className="w-full max-w-md shadow-lg border-pink-200">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center text-zinc-800">
            Verify Your Account
          </CardTitle>
          <CardDescription className="text-center text-zinc-500">
            Please enter the 6-digit code sent to your email.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="code" className="text-zinc-700 block text-center">
                Verification Code
              </Label>
              <Input
                id="code"
                placeholder="123456"
                maxLength={6}
                {...register('code')}
                className={`text-center text-2xl tracking-[0.5em] font-bold h-14 focus-visible:border-pink-500 focus-visible:ring-pink-500/30 ${
                  errors.code ? 'border-red-500' : ''
                }`}
              />
              {errors.code && (
                <p className="text-xs text-red-500 text-center">{errors.code.message}</p>
              )}
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <Button
              type="submit"
              disabled={isVerifyLoading || !sessionId}
              className="w-full bg-pink-600 hover:bg-pink-700 text-white transition-colors h-11"
            >
              {isVerifyLoading ? 'Verifying...' : 'Verify Account'}
            </Button>
            <div className="text-center text-sm text-zinc-600">
              Didn&apos;t receive a code?{' '}
              <button
                type="button"
                className="font-semibold text-pink-600 hover:text-pink-700 hover:underline"
                onClick={() => alert('Resend functionality coming soon!')}
              >
                Resend
              </button>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}

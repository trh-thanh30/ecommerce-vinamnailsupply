'use client';

import { useAuth } from '@/app/hooks/useAuth';
import { VerifyInput, verifySchema } from '@/app/schema/auth.schema';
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
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';

import { useCountdown } from '@/app/hooks/useCountdown';

export function VerifyView() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('sessionId') || '';
  const { verify, isVerifyLoading, resendVerification, isResending } = useAuth();
  const toast = useToast();
  const { secondsLeft, isCounting, start: startCountdown } = useCountdown('verify', 60);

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

  const handleResend = async () => {
    if (!sessionId) {
      toast.error('Verification session expired. Please register again.');
      return;
    }
    try {
      await resendVerification(sessionId);
      toast.success('Verification code resent! Please check your email.');
      startCountdown();
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to resend code. Please try again.';
      toast.error(message);
    }
  };

  return (
    <div className="w-full animate-in fade-in slide-in-from-bottom-2 duration-500">
      <Card className="w-full  border-pink-100/50 backdrop-blur-sm bg-white/95">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-medium text-center text-zinc-800">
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
                className={`h-14 border-primary-100 text-center text-2xl font-medium tracking-[0.5em] focus-visible:border-primary-400 focus-visible:ring-primary-400/30 ${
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
              className="w-full cursor-pointer bg-primary-500 hover:bg-primary-600 text-white transition-colors h-10 text-sm"
            >
              {isVerifyLoading ? 'Verifying...' : 'Verify Account'}
            </Button>
            <div className="text-center text-sm text-zinc-600">
              Didn&apos;t receive a code?{' '}
              <button
                type="button"
                className="font-medium text-pink-600 hover:text-pink-700 hover:underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={handleResend}
                disabled={isResending || !sessionId || isCounting}
              >
                {isResending ? 'Sending...' : isCounting ? `Resend (${secondsLeft}s)` : 'Resend'}
              </button>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}

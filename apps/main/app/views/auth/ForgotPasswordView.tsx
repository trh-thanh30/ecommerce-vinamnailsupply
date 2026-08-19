'use client';

import { useAuth } from '@/app/hooks/useAuth';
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
import { ChevronLeft, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  ForgotPasswordInput,
  forgotPasswordSchema,
  ResetPasswordInput,
  resetPasswordSchema,
} from '../../schema/auth.schema';

import { useCountdown } from '@/app/hooks/useCountdown';

const PASSWORD_RESET_REQUEST_MESSAGE =
  "If an account exists for this email, we've sent a password reset code. Please check your inbox and spam folder.";

export function ForgotPasswordView() {
  const { forgotPassword, resetPassword, isForgotPasswordLoading, isResetPasswordLoading } =
    useAuth();
  const toast = useToast();
  const { secondsLeft, isCounting, start: startCountdown } = useCountdown('forgot-password', 60);

  // Step management: 'request' or 'reset'
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [sessionId, setSessionId] = useState<string>('');
  const [showPassword, setShowPassword] = useState(false);

  // Form for Step 1: Request Reset
  const requestForm = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  // Form for Step 2: Reset Password
  const resetForm = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
  });

  // Handle Step 1
  const onRequestSubmit = async (data: ForgotPasswordInput) => {
    try {
      const result = await forgotPassword(data);

      // Kiểm tra sessionId trả về từ BE
      const sId = result?.sessionId || result;

      if (sId && typeof sId === 'string') {
        setSessionId(sId);
        resetForm.reset({ code: '', password: '', confirmPassword: '' });
        setStep('reset');
        toast.success(PASSWORD_RESET_REQUEST_MESSAGE);
        startCountdown();
      } else {
        toast.error('Failed to get session. Please try again.');
      }
    } catch (error: unknown) {
      // Catch error to prevent Next.js overlay.
      const message =
        error instanceof Error ? error.message : 'Failed to send reset code. Please try again.';
      toast.error(message);
    }
  };

  const handleResendCode = async () => {
    const email = requestForm.getValues('email');
    if (!email) return;
    try {
      await forgotPassword({ email });
      toast.success(PASSWORD_RESET_REQUEST_MESSAGE);
      startCountdown();
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to resend code. Please try again.';
      toast.error(message);
    }
  };

  // Handle Step 2
  const onResetSubmit = async (data: ResetPasswordInput) => {
    try {
      await resetPassword({ ...data, sessionId });
      toast.success('Password updated successfully! You can now sign in.');
      // Redirect handled by useAuth or manually here if needed
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to update password. Please try again.';
      toast.error(message);
    }
  };

  return (
    <div className="w-full animate-in fade-in slide-in-from-bottom-2 duration-500">
      <Card className="w-full  border-pink-100/50 backdrop-blur-sm bg-white/95">
        <CardHeader className="space-y-1">
          <div className="flex items-center mb-2">
            <Link
              href="/login"
              className="text-sm text-zinc-500 hover:text-primary-400 flex items-center gap-1 transition-colors group"
            >
              <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
              Back to Sign In
            </Link>
          </div>
          <CardTitle className="text-2xl font-medium text-center text-zinc-800">
            {step === 'request' ? 'Forgot Password ?' : 'Set New Password'}
          </CardTitle>
          <CardDescription className="text-center text-zinc-500">
            {step === 'request'
              ? 'Enter your email to receive a 6-digit reset code.'
              : PASSWORD_RESET_REQUEST_MESSAGE}
          </CardDescription>
        </CardHeader>

        {step === 'request' ? (
          /* STEP 1: REQUEST FORM */
          <form onSubmit={requestForm.handleSubmit(onRequestSubmit)}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-zinc-700">
                  Email Address
                </Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  placeholder="name@example.com"
                  {...requestForm.register('email')}
                  className={`focus-visible:border-primary-400 focus-visible:ring-primary-400/30 border-primary-100 ${requestForm.formState.errors.email ? 'border-red-500' : ''}`}
                />
                {requestForm.formState.errors.email && (
                  <p className="text-xs text-red-500">
                    {requestForm.formState.errors.email.message}
                  </p>
                )}
              </div>
            </CardContent>
            <CardFooter>
              <Button
                type="submit"
                disabled={isForgotPasswordLoading}
                className="w-full cursor-pointer bg-primary-500 hover:bg-primary-600 text-white transition-colors h-10 text-sm"
              >
                {isForgotPasswordLoading ? 'Sending...' : 'Send Reset Code'}
              </Button>
            </CardFooter>
          </form>
        ) : (
          /* STEP 2: RESET FORM */
          <form onSubmit={resetForm.handleSubmit(onResetSubmit)}>
            <input
              id="reset-username"
              name="username"
              type="email"
              autoComplete="username"
              value={requestForm.getValues('email')}
              readOnly
              tabIndex={-1}
              aria-hidden="true"
              className="hidden"
            />
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="code" className="text-zinc-700">
                  Reset Code
                </Label>
                <Input
                  id="code"
                  type="text"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="123456"
                  maxLength={6}
                  {...resetForm.register('code')}
                  onInput={(event) => {
                    if (!/^\d{0,6}$/.test(event.currentTarget.value)) {
                      event.currentTarget.value = '';
                      resetForm.setValue('code', '');
                    }
                  }}
                  className={`text-center font-medium tracking-widest ${resetForm.formState.errors.code ? 'border-red-500' : ''}`}
                />
                {resetForm.formState.errors.code && (
                  <p className="text-xs text-red-500">{resetForm.formState.errors.code.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="new-password">New Password</Label>
                <div className="relative">
                  <Input
                    id="new-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    {...resetForm.register('password')}
                    className={resetForm.formState.errors.password ? 'border-red-500' : ''}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {resetForm.formState.errors.password && (
                  <p className="text-xs text-red-500">
                    {resetForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-new-password">Confirm Password</Label>
                <Input
                  id="confirm-new-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  {...resetForm.register('confirmPassword')}
                  className={resetForm.formState.errors.confirmPassword ? 'border-red-500' : ''}
                />
                {resetForm.formState.errors.confirmPassword && (
                  <p className="text-xs text-red-500">
                    {resetForm.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-2">
              <Button
                type="submit"
                disabled={isResetPasswordLoading}
                className="w-full cursor-pointer bg-primary-500 hover:bg-primary-600 text-white transition-colors h-10 text-sm"
              >
                {isResetPasswordLoading ? 'Updating...' : 'Update Password'}
              </Button>
              <div className="text-center text-sm text-zinc-600 mt-2">
                Didn&apos;t receive a code?{' '}
                <button
                  type="button"
                  className="font-medium text-primary-400 hover:text-primary-500 hover:underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={handleResendCode}
                  disabled={isForgotPasswordLoading || isCounting}
                >
                  {isCounting ? `Resend (${secondsLeft}s)` : 'Resend'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setStep('request')}
                className="text-xs text-zinc-500 hover:text-pink-600 underline mt-2"
              >
                Use a different email
              </button>
            </CardFooter>
          </form>
        )}
      </Card>
    </div>
  );
}

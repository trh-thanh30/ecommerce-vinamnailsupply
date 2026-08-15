'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import {
  requestVerificationSchema,
  RequestVerificationInput,
  verifySchema,
  VerifyInput,
} from '@/app/schema/auth.schema';
import { useAuth } from '@/app/hooks/useAuth';
import { useToast } from '@repo/shared';
import { useCountdown } from '@/app/hooks/useCountdown';

interface VerifyAccountDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  initialEmail?: string;
}

export function VerifyAccountDialog({
  isOpen,
  onOpenChange,
  initialEmail = '',
}: VerifyAccountDialogProps) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [sessionId, setSessionId] = useState<string>('');
  const [email, setEmail] = useState<string>(initialEmail);
  const { requestVerification, verify, resendVerification, isVerifyLoading, isResending } =
    useAuth();
  const toast = useToast();
  const { secondsLeft, isCounting, start: startCountdown } = useCountdown('verify-dialog', 60);

  const emailForm = useForm<RequestVerificationInput>({
    resolver: zodResolver(requestVerificationSchema),
    defaultValues: { email: initialEmail },
  });

  const codeForm = useForm<VerifyInput>({
    resolver: zodResolver(verifySchema),
  });

  const onEmailSubmit = async (data: RequestVerificationInput) => {
    try {
      const result = await requestVerification(data);
      setSessionId(result.sessionId);
      setEmail(data.email);
      setStep('code');
      toast.success('Verification code sent! Please check your email.');
      startCountdown();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to send verification code.';
      toast.error(message);
    }
  };

  const onCodeSubmit = async (data: VerifyInput) => {
    try {
      await verify({ ...data, sessionId });
      toast.success('Account verified successfully!');
      onOpenChange(false);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Verification failed.';
      toast.error(message);
    }
  };

  const handleResend = async () => {
    try {
      await resendVerification(sessionId);
      toast.success('Verification code resent!');
      startCountdown();
    } catch {
      toast.error('Failed to resend code.');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-medium">
            {step === 'email' ? 'Verify Account' : 'Enter Code'}
          </DialogTitle>
          <DialogDescription className="text-center">
            {step === 'email'
              ? 'Enter your email to receive a verification code.'
              : `Enter the 6-digit code sent to ${email}`}
          </DialogDescription>
        </DialogHeader>

        {step === 'email' ? (
          <form
            key="email-step"
            onSubmit={emailForm.handleSubmit(onEmailSubmit)}
            className="space-y-4 py-4"
            autoComplete="off"
          >
            <div className="space-y-2">
              <Label htmlFor="verify-email">Email Address</Label>
              <Input
                id="verify-email"
                type="email"
                placeholder="name@example.com"
                {...emailForm.register('email')}
                className={`border-primary-100 focus-visible:border-primary-400 focus-visible:ring-primary-400/30 ${
                  emailForm.formState.errors.email ? 'border-red-500' : ''
                }`}
              />
              {emailForm.formState.errors.email && (
                <p className="text-xs text-red-500 font-medium">
                  {emailForm.formState.errors.email.message}
                </p>
              )}
            </div>
            <Button
              size={'lg'}
              type="submit"
              disabled={isVerifyLoading}
              className="w-full cursor-pointer bg-primary-500 hover:bg-primary-600 text-white transition-colors h-10 text-sm"
            >
              {isVerifyLoading ? 'Sending...' : 'Send Verification Code'}
            </Button>
          </form>
        ) : (
          <form
            key="code-step"
            onSubmit={codeForm.handleSubmit(onCodeSubmit)}
            className="space-y-4 py-4"
            autoComplete="off"
          >
            <div className="space-y-2">
              <Label htmlFor="verify-code" className="block text-center text-sm font-medium">
                6-Digit Code
              </Label>
              <Input
                id="verify-code"
                placeholder="000000"
                maxLength={6}
                autoComplete="one-time-code"
                {...codeForm.register('code')}
                className={`h-12 border-primary-100 text-center text-2xl font-medium tracking-[0.5em] focus-visible:border-primary-400 focus-visible:ring-primary-400/30 ${
                  codeForm.formState.errors.code ? 'border-red-500' : ''
                }`}
              />
              {codeForm.formState.errors.code && (
                <p className="text-xs text-red-500 text-center font-medium">
                  {codeForm.formState.errors.code.message}
                </p>
              )}
            </div>
            <Button
              type="submit"
              disabled={isVerifyLoading}
              className="w-full cursor-pointer bg-primary-500 hover:bg-primary-600 text-white transition-colors h-10 text-sm"
            >
              {isVerifyLoading ? 'Verifying...' : 'Verify Now'}
            </Button>
            <div className="text-center text-sm text-zinc-500">
              Didn&apos;t receive code?{' '}
              <button
                type="button"
                onClick={handleResend}
                disabled={isResending || isCounting}
                className="text-primary-400 font-medium hover:underline disabled:opacity-50"
              >
                {isResending ? 'Sending...' : isCounting ? `Resend (${secondsLeft}s)` : 'Resend'}
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

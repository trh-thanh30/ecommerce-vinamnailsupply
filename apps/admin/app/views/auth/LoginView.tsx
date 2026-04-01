'use client';

import { useAuth } from '@/app/features/auth/hooks/use-auth';
import { loginSchema, type LoginFormValues } from '@/app/schema/login.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Eye, EyeOff, Loader2, Lock, ShieldCheck, User } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

export function LoginView() {
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const toast = useToast();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      usernameOrEmail: '',
      password: '',
    },
  });

  const onSubmit = (data: LoginFormValues) => {
    login.mutate(data, {
      onSuccess: () => {
        toast.success('Login success. Redirecting to dashboard...');
        router.push('/');
      },
      onError: (err) => {
        toast.error(err.message || 'Login failed. Please try again.');
      },
    });
  };

  return (
    <div className="flex min-h-screen">
      {/* ─── Left panel: Form ─────────────────────────────────────────────── */}
      <div className="flex w-full flex-col justify-center px-8 py-12 lg:w-1/2 lg:px-16 xl:px-24">
        {/* Logo / Brand */}
        <div className="lg:mb-8 mb-5 flex items-center justify-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-foreground">
            <ShieldCheck className="h-5 w-5 text-background" />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-foreground">
            Admin Portal
          </span>
        </div>

        {/* Heading */}
        <div className="md:mb-8 mb-5 flex items-center justify-center flex-col ">
          <h1 className="mb-1.5 text-[2rem] font-bold leading-tight tracking-tight text-foreground">
            Welcome back
          </h1>
          <p className="text-sm text-muted-foreground">
            Sign in to your administrator account to continue.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          {/* Username / Email */}
          <div className="space-y-1.5">
            <Label htmlFor="usernameOrEmail" data-invalid={!!errors.usernameOrEmail || undefined}>
              Username/Email
            </Label>
            <div className="relative">
              <User
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: errors.usernameOrEmail ? 'rgb(239 68 68)' : undefined }}
              />
              <Input
                id="usernameOrEmail"
                type="text"
                autoComplete="username"
                placeholder="Enter your username or email"
                className="pl-9 rounded-sm placeholder:text-sm text-sm"
                aria-invalid={!!errors.usernameOrEmail}
                {...register('usernameOrEmail')}
              />
            </div>
            {errors.usernameOrEmail && (
              <p className="text-xs text-red-500">{errors.usernameOrEmail.message}</p>
            )}
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <Label htmlFor="password" data-invalid={!!errors.password || undefined}>
              Password
            </Label>
            <div className="relative">
              <Lock
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: errors.password ? 'rgb(239 68 68)' : undefined }}
              />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                className="pl-9 pr-10 rounded-sm placeholder:text-sm text-sm"
                aria-invalid={!!errors.password}
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 transition hover:text-foreground"
                style={{ color: errors.password ? 'rgb(239 68 68)' : undefined }}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-red-500">{errors.password.message}</p>}
          </div>

          {/* Forgot password */}
          <div className="flex justify-end">
            <a
              href="#"
              className="text-xs text-muted-foreground underline-offset-4 transition hover:text-foreground hover:underline"
            >
              Forgot password?
            </a>
          </div>

          {/* Submit */}
          <Button
            type="submit"
            disabled={login.isPending}
            className="w-full rounded-sm cursor-pointer bg-gray-900 text-white"
            size="lg"
          >
            {login.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in…
              </>
            ) : (
              'Sign in'
            )}
          </Button>
        </form>

        {/* Footer note */}
        <p className="md:mt-6 mt-4 text-xs text-muted-foreground">
          Access restricted to authorized administrators only.
        </p>
      </div>

      {/* ─── Right panel: Illustration ────────────────────────────────────── */}
      <div className="hidden bg-gray-100 gap-4 lg:flex lg:w-1/2 lg:flex-col lg:items-center lg:justify-center p-12">
        <Image
          src="/auth/asset-beside.svg"
          alt="Admin illustration"
          width={560}
          height={560}
          className="object-contain"
          priority
        />

        <div className=" space-y-2 text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Ecommerce · Admin Portal
          </p>
          <p className="text-lg font-semibold leading-snug text-foreground">
            The best of luxury brand values, high quality
            <br />
            products, and innovative services.
          </p>
        </div>
      </div>
    </div>
  );
}

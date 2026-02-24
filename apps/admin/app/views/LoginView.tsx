'use client';

import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import { useState } from 'react';

export function LoginView() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    // TODO: hook up to login API via http client from @repo/shared
    setTimeout(() => setIsLoading(false), 1500);
  };

  return (
    <div className="flex min-h-screen">
      {/* ─── Left panel: Form ─────────────────────────────────────────────── */}
      <div className="flex w-full flex-col justify-center px-8 py-12 md:w-1/2 lg:px-16 xl:px-24">
        {/* Logo / Brand */}
        <div className="mb-10 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-foreground">
            <ShieldCheck className="h-5 w-5 text-background" />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-foreground">
            Admin Portal
          </span>
        </div>

        {/* Heading */}
        <div className="mb-8">
          <h1 className="mb-1.5 text-[2rem] font-bold leading-tight tracking-tight text-foreground">
            Welcome back
          </h1>
          <p className="text-sm text-muted-foreground">
            Sign in to your administrator account to continue.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Username / Email */}
          <div className="space-y-1.5">
            <Label htmlFor="identity">Username or Email</Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="identity"
                name="identity"
                type="text"
                autoComplete="username"
                required
                placeholder="Enter your username or email"
                className="pl-9"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                placeholder="Enter your password"
                className="pl-9 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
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
          <Button type="submit" disabled={isLoading} className="w-full" size="lg">
            {isLoading ? (
              <>
                <svg
                  className="h-4 w-4 animate-spin"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Signing in…
              </>
            ) : (
              'Sign in'
            )}
          </Button>
        </form>

        {/* Footer note */}
        <p className="mt-10 text-xs text-muted-foreground">
          Access restricted to authorized administrators only.
        </p>
      </div>

      {/* ─── Right panel: Dark artistic ────────────────────────────────────── */}
      <div className="relative hidden overflow-hidden md:flex md:w-1/2 md:flex-col md:justify-end">
        <div className="absolute inset-0 bg-[oklch(0.13_0.02_250)]" />

        {/* Floating orbs */}
        <div className="absolute right-[18%] top-[15%] h-20 w-20 rounded-full bg-[oklch(0.93_0.18_95)] opacity-90 blur-[2px]" />
        <div className="absolute bottom-[30%] left-[12%] h-14 w-14 rounded-full bg-[oklch(0.93_0.18_95)] opacity-90 blur-[2px]" />
        <div className="absolute bottom-[12%] left-[38%] h-8 w-8 rounded-full bg-[oklch(0.93_0.18_95)] opacity-70" />

        {/* Abstract 3-D boxes */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative h-64 w-64">
            <div
              className="absolute left-4 top-6 h-28 w-28 rounded-2xl bg-gradient-to-br from-[oklch(0.55_0.06_45)] to-[oklch(0.32_0.04_45)]"
              style={{
                transform: 'rotate(-18deg) translateY(-8px)',
                boxShadow: '8px 12px 28px rgba(0,0,0,0.5)',
              }}
            />
            <div
              className="absolute bottom-8 right-4 h-36 w-28 rounded-2xl bg-gradient-to-b from-[oklch(0.48_0.06_45)] to-[oklch(0.28_0.04_45)]"
              style={{ transform: 'rotate(8deg)', boxShadow: '8px 16px 32px rgba(0,0,0,0.6)' }}
            />
            <div
              className="absolute left-20 top-32 h-20 w-20 rounded-xl bg-gradient-to-br from-[oklch(0.60_0.08_50)] to-[oklch(0.35_0.05_50)] opacity-80"
              style={{ transform: 'rotate(28deg)', boxShadow: '4px 8px 20px rgba(0,0,0,0.4)' }}
            />
          </div>
        </div>

        {/* Bottom caption */}
        <div className="relative z-10 p-10">
          <p className="text-xs font-medium uppercase tracking-widest text-white/30">
            Ecommerce · Admin Portal
          </p>
          <p className="mt-1 text-lg font-semibold leading-snug text-white/70">
            Manage your store,
            <br />
            orders and team from here.
          </p>
        </div>
      </div>
    </div>
  );
}

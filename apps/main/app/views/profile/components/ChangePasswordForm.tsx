'use client';

import { type ChangePasswordInput } from '@/app/schema/auth.schema';
import { cn } from '@/lib/utils';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Eye, EyeOff, Loader2, LockKeyhole, X } from 'lucide-react';
import { useState } from 'react';
import { type UseFormReturn } from 'react-hook-form';

const passwordInputClassName =
  'rounded-xl border-zinc-100 pr-10 focus-visible:border-primary-400 focus-visible:ring-0 focus-visible:ring-offset-0';

type PasswordFieldName = keyof Pick<
  ChangePasswordInput,
  'currentPassword' | 'password' | 'confirmPassword'
>;

type VisiblePasswordFields = Record<PasswordFieldName, boolean>;

interface ChangePasswordFormProps {
  form: UseFormReturn<ChangePasswordInput>;
  isPending: boolean;
  onSubmit: (data: ChangePasswordInput) => void;
  className?: string;
  isDisabled?: boolean;
  onCancel?: () => void;
}

export function ChangePasswordForm({
  form,
  isPending,
  onSubmit,
  className,
  isDisabled = false,
  onCancel,
}: ChangePasswordFormProps) {
  const isFormDisabled = isDisabled || isPending;
  const [visibleFields, setVisibleFields] = useState<VisiblePasswordFields>({
    currentPassword: false,
    password: false,
    confirmPassword: false,
  });

  const togglePasswordVisibility = (field: PasswordFieldName) => {
    setVisibleFields((current) => ({ ...current, [field]: !current[field] }));
  };

  return (
    <div
      className={cn(
        'space-y-6 rounded-3xl border border-zinc-100 bg-white md:p-6 p-4 shadow-sm',
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 md:text-sm text-xs font-semibold text-primary-400">
          <LockKeyhole size={20} className="text-primary-400" />
          Change Password
        </h3>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isFormDisabled}
            className="rounded-full p-2 text-zinc-400 transition-all hover:bg-zinc-100 hover:text-zinc-600 disabled:pointer-events-none disabled:opacity-60"
            aria-label="Close password form"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <PasswordField
          autoComplete="current-password"
          disabled={isFormDisabled}
          error={form.formState.errors.currentPassword?.message}
          isVisible={visibleFields.currentPassword}
          label="Current Password"
          registration={form.register('currentPassword')}
          onToggleVisibility={() => togglePasswordVisibility('currentPassword')}
        />

        <PasswordField
          autoComplete="new-password"
          disabled={isFormDisabled}
          error={form.formState.errors.password?.message}
          isVisible={visibleFields.password}
          label="New Password"
          registration={form.register('password')}
          onToggleVisibility={() => togglePasswordVisibility('password')}
        />

        <PasswordField
          autoComplete="new-password"
          disabled={isFormDisabled}
          error={form.formState.errors.confirmPassword?.message}
          isVisible={visibleFields.confirmPassword}
          label="Confirm Password"
          registration={form.register('confirmPassword')}
          onToggleVisibility={() => togglePasswordVisibility('confirmPassword')}
        />

        <div className={cn('pt-2', onCancel && 'flex flex-col gap-3 sm:flex-row')}>
          <button
            type="submit"
            disabled={isFormDisabled}
            className={cn(
              'flex items-center justify-center rounded-xl bg-primary-400 py-3 text-xs font-semibold text-white transition-all hover:bg-primary-500 disabled:pointer-events-none disabled:opacity-60',
              onCancel ? 'flex-1' : 'w-full',
            )}
          >
            {isPending ? (
              <>
                <Loader2 size={16} className="mr-2 animate-spin" />
                Updating...
              </>
            ) : (
              'Update Password'
            )}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isFormDisabled}
              className="flex-1 rounded-xl border border-zinc-200 bg-white py-3 text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:pointer-events-none disabled:opacity-60"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function PasswordField({
  autoComplete,
  disabled,
  error,
  isVisible,
  label,
  registration,
  onToggleVisibility,
}: {
  autoComplete: string;
  disabled: boolean;
  error?: string;
  isVisible: boolean;
  label: string;
  registration: ReturnType<UseFormReturn<ChangePasswordInput>['register']>;
  onToggleVisibility: () => void;
}) {
  return (
    <div className="space-y-2">
      <Label className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
        {label}
      </Label>
      <div className="relative">
        <Input
          type={isVisible ? 'text' : 'password'}
          autoComplete={autoComplete}
          disabled={disabled}
          {...registration}
          className={passwordInputClassName}
        />
        <button
          type="button"
          onClick={onToggleVisibility}
          disabled={disabled}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 transition-colors hover:text-primary-400 disabled:pointer-events-none disabled:opacity-50"
          aria-label={isVisible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        >
          {isVisible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {error && <p className="text-[10px] font-semibold text-red-500">{error}</p>}
    </div>
  );
}

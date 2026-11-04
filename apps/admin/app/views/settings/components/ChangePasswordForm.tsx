'use client';

import { useUnsavedChangesGuard } from '@/app/hooks/use-unsaved-changes-guard';

import { useFormSave } from '@/app/hooks/use-form-save';

import {
  adminChangePasswordSchema,
  type AdminChangePasswordFormValues,
} from '@/app/schema/settings.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { ChevronDown, Loader2, LockKeyhole } from 'lucide-react';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';

interface ChangePasswordFormProps {
  isPending: boolean;
  onSubmit: (data: AdminChangePasswordFormValues, reset: () => void) => void;
}

export function ChangePasswordForm({ isPending, onSubmit }: ChangePasswordFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const contentId = useId();
  const form = useForm<AdminChangePasswordFormValues>({
    resolver: zodResolver(adminChangePasswordSchema),
    defaultValues: {
      currentPassword: '',
      password: '',
      confirmPassword: '',
    },
  });

  useUnsavedChangesGuard({ isDirty: form.formState.isDirty, isSubmitting: isPending });

  const handleSave = useFormSave(
    form.formState.isDirty,
    isPending,
    form.handleSubmit((data) => onSubmit(data, () => form.reset())),
  );

  return (
    <section className="p-4 sm:p-6">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={() => setIsOpen((open) => !open)}
        className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        <span className="space-y-1">
          <span className="flex items-center gap-2 text-base font-medium">
            <LockKeyhole className="h-4 w-4 text-muted-foreground" />
            Change Password
          </span>
          <span className="block text-sm text-muted-foreground">
            Update your admin password for future sign-ins.
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-300 motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>
      <div
        id={contentId}
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out motion-reduce:transition-none ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="pt-6">
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Current Password *</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  placeholder="Enter current password"
                  {...form.register('currentPassword')}
                />
                {form.formState.errors.currentPassword && (
                  <p className="text-xs text-red-500">
                    {String(form.formState.errors.currentPassword.message)}
                  </p>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="password">New Password *</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter new password"
                    {...form.register('password')}
                  />
                  {form.formState.errors.password && (
                    <p className="text-xs text-red-500">
                      {String(form.formState.errors.password.message)}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm Password *</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirm new password"
                    {...form.register('confirmPassword')}
                  />
                  {form.formState.errors.confirmPassword && (
                    <p className="text-xs text-red-500">
                      {String(form.formState.errors.confirmPassword.message)}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={isPending}>
                  {isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <LockKeyhole className="mr-2 h-4 w-4" />
                  )}
                  Update Password
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

'use client';

import { useAuth } from '@/app/features/auth/hooks/use-auth';
import {
  adminChangePasswordSchema,
  type AdminChangePasswordFormValues,
} from '@/app/schema/settings.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Loader2, LockKeyhole, ShieldCheck, UserCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';

export function SettingsView() {
  const router = useRouter();
  const { user, changePassword, logout } = useAuth();
  const toast = useToast();

  const form = useForm<AdminChangePasswordFormValues>({
    resolver: zodResolver(adminChangePasswordSchema),
    defaultValues: {
      currentPassword: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = (data: AdminChangePasswordFormValues) => {
    changePassword.mutate(data, {
      onSuccess: async () => {
        form.reset();
        await logout.mutateAsync();
        toast.success('Password updated successfully. Please sign in again.');
        router.replace('/login');
      },
      onError: (error) => {
        toast.error(error.message || 'Failed to update password');
      },
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your administrator account and security preferences.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1.4fr]">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
            <CardDescription>Your current administrator profile details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border bg-primary/10">
                <UserCircle className="h-7 w-7 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user?.username || 'Admin User'}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {user?.email || 'No email'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border p-4">
              <div className="mb-3 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                <p className="text-sm font-medium">Role & Access</p>
              </div>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>
                  Role:
                  <span className="ml-2 font-medium text-foreground">{user?.role || 'ADMIN'}</span>
                </p>
                <p>Use a strong password and rotate it periodically for better security.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
            <CardDescription>Update your admin password for future sign-ins.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                <Button
                  type="submit"
                  disabled={changePassword.isPending}
                  className="cursor-pointer"
                >
                  {changePassword.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <LockKeyhole className="mr-2 h-4 w-4" />
                  )}
                  Update Password
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

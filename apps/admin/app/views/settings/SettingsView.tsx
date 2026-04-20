'use client';

import { useAuth } from '@/app/features/auth/hooks/use-auth';
import {
  type AdminChangePasswordFormValues,
  type AdminProfileFormValues,
} from '@/app/schema/settings.schema';
import { useToast } from '@repo/shared';
import { useRouter } from 'next/navigation';
import { AccountSummary } from './components/AccountSummary';
import { ChangePasswordForm } from './components/ChangePasswordForm';
import { EditInfoForm } from './components/EditInfoForm';

export function SettingsView() {
  const router = useRouter();
  const { user, updateProfile, updateAvatar, changePassword, logout } = useAuth();
  const toast = useToast();

  const handleInfoSubmit = async (data: AdminProfileFormValues, avatarFile: File | null) => {
    try {
      await updateProfile.mutateAsync(data);
      if (avatarFile) {
        await updateAvatar.mutateAsync(avatarFile);
      }
      toast.success('Profile updated successfully');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update profile';
      toast.error(message);
    }
  };

  const handlePasswordSubmit = (data: AdminChangePasswordFormValues, reset: () => void) => {
    changePassword.mutate(data, {
      onSuccess: async () => {
        reset();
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
    <div className="mx-auto max-w-8xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
        <p className="text-sm text-muted-foreground">
          Manage your administrator account and security preferences.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.6fr]">
        <AccountSummary user={user} />
        <div className="space-y-6">
          <EditInfoForm
            user={user}
            isPending={updateProfile.isPending || updateAvatar.isPending}
            onSubmit={handleInfoSubmit}
          />
          <ChangePasswordForm
            isPending={changePassword.isPending || logout.isPending}
            onSubmit={handlePasswordSubmit}
          />
        </div>
      </div>
    </div>
  );
}

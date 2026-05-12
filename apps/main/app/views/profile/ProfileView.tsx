'use client';

import { type User as AuthUser, useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { useAuth } from '@/app/hooks/useAuth';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@repo/shared';
import { Avatar, AvatarFallback, AvatarImage } from '@repo/ui/avatar';
import { Badge } from '@repo/ui/badge';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Camera, Check, Coins, Loader2, LockKeyhole, User, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const optionalText = z
  .string()
  .trim()
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

const profileSchema = z.object({
  full_name: optionalText,
  username: z
    .string()
    .trim()
    .min(2, 'Username must be at least 2 characters')
    .max(80, 'Username is too long'),
  email: z.string().trim().email('Invalid email address').max(160, 'Email is too long'),
  phone: optionalText,
});

type ProfileFormInput = z.infer<typeof profileSchema>;

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Please confirm the password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: "Passwords don't match",
  });

type ChangePasswordFormInput = z.infer<typeof changePasswordSchema>;

const customerTierLabels: Record<AuthUser['customer_tier'], string> = {
  MEMBER: 'Member',
  WHOLESALE: 'Wholesale',
};

export function ProfileView() {
  const { user, setUser } = useAuthStore();
  const {
    updateProfile,
    updateAvatar,
    changePassword,
    logout,
    isUpdatingProfile,
    isChangingPassword,
  } = useAuth();
  const toast = useToast();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [shouldRemoveAvatar, setShouldRemoveAvatar] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: getDefaultValues(user),
  });
  const passwordForm = useForm<ChangePasswordFormInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      password: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    reset(getDefaultValues(user));
  }, [reset, user]);

  useEffect(() => {
    if (!avatarFile) return;

    const previewUrl = URL.createObjectURL(avatarFile);
    setAvatarPreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [avatarFile]);

  const displayName = user?.full_name || user?.username || 'Customer';
  const avatarSrc = useMemo(
    () => (shouldRemoveAvatar ? undefined : avatarPreview || user?.avatar_url || undefined),
    [avatarPreview, shouldRemoveAvatar, user?.avatar_url],
  );

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setAvatarFile(file);
    setShouldRemoveAvatar(false);
    event.target.value = '';
  };

  const handleRemoveAvatar = () => {
    setAvatarFile(null);
    setAvatarPreview(null);
    setShouldRemoveAvatar(true);
    setIsEditing(true);
  };

  const handleCancel = () => {
    reset(getDefaultValues(user));
    setAvatarFile(null);
    setAvatarPreview(null);
    setShouldRemoveAvatar(false);
    setIsEditing(false);
  };

  const onSave = async (data: ProfileFormInput) => {
    try {
      const updatedProfile = await updateProfile(
        shouldRemoveAvatar ? { ...data, avatar_url: null } : data,
      );
      setUser(updatedProfile);

      if (avatarFile) {
        const updatedAvatar = await updateAvatar(avatarFile);
        setUser(updatedAvatar);
      }

      setAvatarFile(null);
      setAvatarPreview(null);
      setShouldRemoveAvatar(false);
      setIsEditing(false);
      toast.success('Profile updated successfully');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update profile';
      toast.error(message);
    }
  };

  const onChangePassword = async (data: ChangePasswordFormInput) => {
    try {
      await changePassword(data);
      passwordForm.reset();
      toast.success('Password updated successfully. Please sign in again.');
      await logout();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update password';
      toast.error(message);
    }
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      <div className="w-full space-y-10 border-b border-zinc-100 pb-10">
        <div className="w-full space-y-2">
          <div className="flex items-center gap-3">
            <User size={32} className="shrink-0 text-primary-400" />
            <h1 className="text-2xl font-semibold tracking-tight text-primary-400">My Profile</h1>
          </div>
          <p className="text-sm font-medium text-zinc-500">
            Manage your personal information and account security.
          </p>
        </div>

        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
          <div className="group relative w-fit">
            <Avatar className="h-24 w-24 border-4 border-white shadow-xl md:h-28 md:w-28">
              <AvatarImage src={avatarSrc} />
              <AvatarFallback className="bg-primary-50 text-2xl font-semibold text-primary-400">
                {displayName[0]}
              </AvatarFallback>
            </Avatar>
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={isUpdatingProfile}
              className="absolute -bottom-1 -right-1 rounded-full bg-primary-400 p-2.5 text-white shadow-lg transition-all hover:bg-primary-500 active:scale-90 disabled:pointer-events-none disabled:opacity-60"
              aria-label="Upload avatar"
            >
              <Camera size={16} />
            </button>
            {avatarSrc && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                disabled={isUpdatingProfile}
                className="absolute -right-0.5 top-1 rounded-full border border-zinc-200 bg-white/90 p-1.5 text-zinc-400 opacity-0 shadow-sm backdrop-blur transition-all hover:border-primary-100 hover:bg-primary-50 hover:text-primary-400 group-hover:opacity-100 active:scale-90 disabled:pointer-events-none disabled:opacity-60"
                aria-label="Remove avatar"
              >
                <X size={12} strokeWidth={2.5} />
              </button>
            )}
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 md:text-3xl">
                {displayName}
              </h2>
              <Badge className="rounded-full hover:bg-primary-50 border-primary-100 bg-primary-50 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-primary-500 shadow-none">
                {customerTierLabels[user?.customer_tier ?? 'MEMBER']}
              </Badge>
            </div>
            <p className="font-medium text-zinc-500">
              {user?.created_at ? `Customer since ${formatMonthYear(user.created_at)}` : 'Customer'}
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-700">
              <Coins size={15} className="shrink-0" />
              <span>{(user?.loyalty_points_balance ?? 0).toLocaleString()} loyalty points</span>
            </div>
            {avatarFile && (
              <p className="max-w-[260px] truncate text-xs font-medium text-primary-500">
                {avatarFile.name}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-6 rounded-3xl border border-zinc-100 bg-white p-8 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-primary-400">
              <User size={20} className="text-primary-400" />
              Personal Information
            </h3>
            {isEditing || avatarFile || shouldRemoveAvatar ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={isUpdatingProfile}
                  className="rounded-full p-2 text-zinc-400 transition-all hover:bg-zinc-100 hover:text-zinc-600 disabled:pointer-events-none disabled:opacity-60"
                  aria-label="Cancel editing"
                >
                  <X size={18} />
                </button>
                <button
                  type="button"
                  onClick={handleSubmit(onSave)}
                  disabled={isUpdatingProfile}
                  className="rounded-full p-2 text-green-600 transition-all hover:bg-green-50 disabled:pointer-events-none disabled:opacity-60"
                  aria-label="Save profile"
                >
                  {isUpdatingProfile ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Check size={18} />
                  )}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="text-xs font-semibold text-primary-400 hover:cursor-pointer hover:underline"
              >
                Edit
              </button>
            )}
          </div>

          {isEditing || avatarFile || shouldRemoveAvatar ? (
            <form className="space-y-4" onSubmit={handleSubmit(onSave)}>
              <div className="space-y-2">
                <Label className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                  Full Name
                </Label>
                <Input
                  {...register('full_name')}
                  className="rounded-xl border-zinc-100  focus:ring-primary-400/20"
                />
                {errors.full_name && (
                  <p className="text-[10px] font-semibold text-red-500">
                    {errors.full_name.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                  Username
                </Label>
                <Input
                  {...register('username')}
                  className="rounded-xl border-zinc-100  focus:ring-primary-400/20"
                />
                {errors.username && (
                  <p className="text-[10px] font-semibold text-red-500">
                    {errors.username.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                  Email Address
                </Label>
                <Input
                  {...register('email')}
                  type="email"
                  className="rounded-xl border-zinc-100  focus:ring-primary-400/20"
                />
                {errors.email && (
                  <p className="text-[10px] font-semibold text-red-500">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                  Phone
                </Label>
                <Input
                  {...register('phone')}
                  className="rounded-xl border-zinc-100  focus:ring-primary-400/20"
                />
                {errors.phone && (
                  <p className="text-[10px] font-semibold text-red-500">{errors.phone.message}</p>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={isUpdatingProfile}
                  className="flex-1 rounded-xl bg-primary-400 py-3 text-xs font-semibold text-white transition-all hover:bg-primary-500 disabled:pointer-events-none disabled:opacity-60"
                >
                  {isUpdatingProfile ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={isUpdatingProfile}
                  className="flex-1 rounded-xl border border-zinc-200 bg-white py-3 text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:pointer-events-none disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <ProfileField label="Full Name" value={user?.full_name || user?.username} />
              <ProfileField label="Username" value={user?.username} />
              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                  Email Address
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-zinc-900">{user?.email || '-'}</p>
                  {user?.is_verified && (
                    <span className="rounded bg-green-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-green-600">
                      Verified
                    </span>
                  )}
                </div>
              </div>
              <ProfileField label="Phone" value={user?.phone} />
            </div>
          )}
        </div>

        <ChangePasswordCard
          form={passwordForm}
          isPending={isChangingPassword}
          onSubmit={onChangePassword}
        />
      </div>
    </div>
  );
}

function ChangePasswordCard({
  form,
  isPending,
  onSubmit,
}: {
  form: ReturnType<typeof useForm<ChangePasswordFormInput>>;
  isPending: boolean;
  onSubmit: (data: ChangePasswordFormInput) => void;
}) {
  return (
    <div className="space-y-6 rounded-3xl border border-zinc-100 bg-white p-8 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-primary-400">
          <LockKeyhole size={20} className="text-primary-400" />
          Change Password
        </h3>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
            Current Password
          </Label>
          <Input
            type="password"
            autoComplete="current-password"
            {...form.register('currentPassword')}
            className="rounded-xl border-zinc-100  focus:ring-primary-400/20"
          />
          {form.formState.errors.currentPassword && (
            <p className="text-[10px] font-semibold text-red-500">
              {form.formState.errors.currentPassword.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
            New Password
          </Label>
          <Input
            type="password"
            autoComplete="new-password"
            {...form.register('password')}
            className="rounded-xl border-zinc-100  focus:ring-primary-400/20"
          />
          {form.formState.errors.password && (
            <p className="text-[10px] font-semibold text-red-500">
              {form.formState.errors.password.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
            Confirm Password
          </Label>
          <Input
            type="password"
            autoComplete="new-password"
            {...form.register('confirmPassword')}
            className="rounded-xl border-zinc-100  focus:ring-primary-400/20"
          />
          {form.formState.errors.confirmPassword && (
            <p className="text-[10px] font-semibold text-red-500">
              {form.formState.errors.confirmPassword.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="flex w-full items-center justify-center rounded-xl bg-primary-400 py-3 text-xs font-semibold text-white transition-all hover:bg-primary-500 disabled:pointer-events-none disabled:opacity-60"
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
      </form>
    </div>
  );
}

function ProfileField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="space-y-1">
      <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
        {label}
      </span>
      <p className="text-sm font-medium text-zinc-900">{value || '-'}</p>
    </div>
  );
}

function getDefaultValues(user: AuthUser | null): ProfileFormInput {
  return {
    full_name: user?.full_name ?? '',
    username: user?.username ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
  };
}

function formatMonthYear(value: string) {
  return new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(value));
}

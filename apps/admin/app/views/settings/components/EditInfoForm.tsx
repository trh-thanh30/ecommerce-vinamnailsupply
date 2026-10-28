'use client';

import type { AdminUser } from '@/app/features/auth/api/auth.api';
import { adminProfileSchema, type AdminProfileFormValues } from '@/app/schema/settings.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Loader2, Save, Upload, UserCircle, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

interface EditInfoFormProps {
  user?: AdminUser;
  isPending: boolean;
  onSubmit: (data: AdminProfileFormValues, avatarFile: File | null) => void;
}

export function EditInfoForm({ user, isPending, onSubmit }: EditInfoFormProps) {
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const form = useForm<AdminProfileFormValues>({
    resolver: zodResolver(adminProfileSchema),
    defaultValues: getDefaultValues(user),
  });

  useEffect(() => {
    form.reset(getDefaultValues(user));
    setAvatarFile(null);
    setAvatarPreview(null);
  }, [form, user]);

  useEffect(() => {
    if (!avatarFile) return;

    const previewUrl = URL.createObjectURL(avatarFile);
    setAvatarPreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [avatarFile]);

  const avatarSrc = useMemo(
    () => avatarPreview || user?.avatar_url || null,
    [avatarPreview, user?.avatar_url],
  );

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setAvatarFile(file);
    event.target.value = '';
  };

  const clearSelectedAvatar = () => {
    setAvatarFile(null);
    setAvatarPreview(null);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit Info</CardTitle>
        <CardDescription>Update your administrator profile details.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={form.handleSubmit((data) => onSubmit(data, avatarFile))}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label>Avatar</Label>
            <div className="flex flex-col items-center gap-4 rounded-lg border bg-surface-subtle p-4 sm:flex-row sm:items-center sm:justify-start">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-background">
                {avatarSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarSrc} alt="Admin avatar" className="h-full w-full object-cover" />
                ) : (
                  <UserCircle className="h-12 w-12 text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0 w-full flex-1 space-y-2 text-center sm:text-left">
                {avatarFile && (
                  <p className="truncate text-xs text-muted-foreground">{avatarFile.name}</p>
                )}
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => avatarInputRef.current?.click()}
                    className="w-full sm:w-auto"
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Image
                  </Button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarChange}
                  />
                  {avatarFile && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={clearSelectedAvatar}
                      disabled={isPending}
                      className="w-full sm:w-auto"
                    >
                      <X className="mr-2 h-4 w-4" />
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="full_name">Full Name</Label>
              <Input id="full_name" placeholder="Enter full name" {...form.register('full_name')} />
              {form.formState.errors.full_name && (
                <p className="text-xs text-red-500">
                  {String(form.formState.errors.full_name.message)}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="username">Username *</Label>
              <Input id="username" placeholder="Enter username" {...form.register('username')} />
              {form.formState.errors.username && (
                <p className="text-xs text-red-500">
                  {String(form.formState.errors.username.message)}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter email"
                {...form.register('email')}
              />
              {form.formState.errors.email && (
                <p className="text-xs text-red-500">
                  {String(form.formState.errors.email.message)}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" placeholder="Enter phone number" {...form.register('phone')} />
              {form.formState.errors.phone && (
                <p className="text-xs text-red-500">
                  {String(form.formState.errors.phone.message)}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-stretch pt-2 sm:justify-end">
            <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
              {isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Changes
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function getDefaultValues(user?: AdminUser): AdminProfileFormValues {
  return {
    full_name: user?.full_name ?? '',
    username: user?.username ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
  };
}

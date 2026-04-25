'use client';

import type {
  CustomerCreateFormValues,
  CustomerUpdateFormValues,
} from '@/app/schema/customer.schema';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Upload, UserCircle, X } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Controller, type UseFormReturn } from 'react-hook-form';

interface BaseCustomerInfoFieldsProps {
  footer?: ReactNode;
  avatarFile?: File | null;
  onAvatarFileChange?: (file: File | null) => void;
  isPending?: boolean;
}

export function CreateCustomerInfoFields({
  form,
  footer,
  avatarFile,
  onAvatarFileChange,
  isPending,
}: BaseCustomerInfoFieldsProps & {
  form: UseFormReturn<CustomerCreateFormValues>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Customer Information</CardTitle>
        <CardDescription>Update the customer profile and account details.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="full_name">Full Name *</Label>
            <Input id="full_name" placeholder="e.g. John Doe" {...form.register('full_name')} />
            {form.formState.errors.full_name && (
              <p className="text-xs text-red-500">
                {String(form.formState.errors.full_name.message)}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              placeholder="e.g. john@example.com"
              {...form.register('email')}
            />
            {form.formState.errors.email && (
              <p className="text-xs text-red-500">{String(form.formState.errors.email.message)}</p>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="username">Username *</Label>
            <Input id="username" placeholder="e.g. johndoe" {...form.register('username')} />
            {form.formState.errors.username && (
              <p className="text-xs text-red-500">
                {String(form.formState.errors.username.message)}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number *</Label>
            <Input id="phone" placeholder="e.g. 0123456789" {...form.register('phone')} />
            {form.formState.errors.phone && (
              <p className="text-xs text-red-500">{String(form.formState.errors.phone.message)}</p>
            )}
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="avatar_url">Avatar URL</Label>
          <Controller
            name="avatar_url"
            control={form.control}
            render={({ field }) => (
              <AvatarImageUpload
                value={field.value || ''}
                avatarFile={avatarFile ?? null}
                onAvatarFileChange={onAvatarFileChange}
                onChange={field.onChange}
                isPending={isPending}
              />
            )}
          />
          {form.formState.errors.avatar_url && (
            <p className="text-xs text-red-500">
              {String(form.formState.errors.avatar_url.message)}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="customer_tier">Customer Tier</Label>
          <Controller
            name="customer_tier"
            control={form.control}
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger id="customer_tier">
                  <SelectValue placeholder="Select customer tier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MEMBER">Member</SelectItem>
                  <SelectItem value="WHOLESALE">Wholesale</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </CardContent>
      {footer ? <CardContent className="pt-0 flex justify-end">{footer}</CardContent> : null}
    </Card>
  );
}

export function EditCustomerInfoFields({
  form,
  footer,
  avatarFile,
  onAvatarFileChange,
  isPending,
}: BaseCustomerInfoFieldsProps & {
  form: UseFormReturn<CustomerUpdateFormValues>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Customer Information</CardTitle>
        <CardDescription>Update the customer profile and account details.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="full_name">Full Name *</Label>
            <Input id="full_name" placeholder="e.g. John Doe" {...form.register('full_name')} />
            {form.formState.errors.full_name && (
              <p className="text-xs text-red-500">
                {String(form.formState.errors.full_name.message)}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              placeholder="e.g. john@example.com"
              {...form.register('email')}
            />
            {form.formState.errors.email && (
              <p className="text-xs text-red-500">{String(form.formState.errors.email.message)}</p>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="username">Username *</Label>
            <Input id="username" placeholder="e.g. johndoe" {...form.register('username')} />
            {form.formState.errors.username && (
              <p className="text-xs text-red-500">
                {String(form.formState.errors.username.message)}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number *</Label>
            <Input id="phone" placeholder="e.g. 0123456789" {...form.register('phone')} />
            {form.formState.errors.phone && (
              <p className="text-xs text-red-500">{String(form.formState.errors.phone.message)}</p>
            )}
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="avatar_url">Avatar URL</Label>
          <Controller
            name="avatar_url"
            control={form.control}
            render={({ field }) => (
              <AvatarImageUpload
                value={field.value || ''}
                avatarFile={avatarFile ?? null}
                onAvatarFileChange={onAvatarFileChange}
                onChange={field.onChange}
                isPending={isPending}
              />
            )}
          />
          {form.formState.errors.avatar_url && (
            <p className="text-xs text-red-500">
              {String(form.formState.errors.avatar_url.message)}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="customer_tier">Customer Tier</Label>
          <Controller
            name="customer_tier"
            control={form.control}
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger id="customer_tier">
                  <SelectValue placeholder="Select customer tier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MEMBER">Member</SelectItem>
                  <SelectItem value="WHOLESALE">Wholesale</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </CardContent>
      {footer ? <CardContent className="pt-0 flex justify-end">{footer}</CardContent> : null}
    </Card>
  );
}

interface AvatarImageUploadProps {
  value: string;
  avatarFile: File | null;
  onAvatarFileChange?: (file: File | null) => void;
  onChange: (value: string) => void;
  isPending?: boolean;
}

function AvatarImageUpload({
  value,
  avatarFile,
  onAvatarFileChange,
  onChange,
  isPending = false,
}: AvatarImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const imageUrl = previewUrl || value;
  const avatarFileName = useMemo(() => avatarFile?.name || '', [avatarFile]);

  useEffect(() => {
    if (!avatarFile) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(avatarFile);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [avatarFile]);

  const handleFileChange = (file: File | null) => {
    onAvatarFileChange?.(file);
  };

  const clearAvatar = () => {
    onAvatarFileChange?.(null);
    onChange('');
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-start">
      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-background">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt="Customer avatar"
            width={80}
            height={80}
            unoptimized
            className="h-full w-full object-cover"
          />
        ) : (
          <UserCircle className="h-12 w-12 text-muted-foreground" />
        )}
      </div>
      <div className="min-w-0 w-full flex-1 space-y-2 text-center sm:text-left">
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
          <Button
            type="button"
            variant="outline"
            onClick={() => inputRef.current?.click()}
            disabled={isPending}
            className="w-full sm:w-auto"
          >
            <Upload className="mr-2 h-4 w-4" />
            Upload Image
          </Button>
          {imageUrl ? (
            <Button
              type="button"
              variant="ghost"
              onClick={clearAvatar}
              disabled={isPending}
              className="w-full sm:w-auto"
            >
              <X className="mr-2 h-4 w-4" />
              Remove
            </Button>
          ) : null}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            handleFileChange(event.currentTarget.files?.[0] ?? null);
            event.currentTarget.value = '';
          }}
        />
        {avatarFileName ? (
          <p className="truncate text-xs text-muted-foreground">{avatarFileName}</p>
        ) : null}
        {value ? <p className="truncate text-xs text-muted-foreground">{value}</p> : null}
      </div>
    </div>
  );
}

'use client';

import { useCreateCustomer, useUpdateCustomer } from '@/app/features/customers/hooks/use-customers';
import { customerSchema, type CustomerFormValues } from '@/app/schema/customer.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { ChevronLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

interface CustomerFormViewProps {
  customerId?: string;
  initialData?: Partial<CustomerFormValues>;
  mode?: 'create' | 'edit';
}

export function CustomerFormView({
  customerId,
  initialData,
  mode = 'create',
}: CustomerFormViewProps) {
  const router = useRouter();
  const { success: toastSuccess, error: toastError } = useToast();
  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer(customerId ?? '');

  const isSubmitting = createCustomer.isPending || updateCustomer.isPending;

  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      email: initialData?.email || '',
      username: initialData?.username || '',
      full_name: initialData?.full_name || '',
      phone: initialData?.phone || '',
      password: '',
      confirmPassword: '',
      avatar_url: initialData?.avatar_url || '',
      ...initialData,
    },
  });

  useEffect(() => {
    if (initialData) {
      form.reset({
        ...form.getValues(),
        ...initialData,
      });
    }
  }, [initialData, form]);

  const onSubmit = (data: CustomerFormValues) => {
    if (mode === 'edit' && customerId) {
      // For edit, only send password if it's provided
      const payload = { ...data };
      if (!payload.password) {
        delete payload.password;
        delete payload.confirmPassword;
      }

      updateCustomer.mutate(payload, {
        onSuccess: () => {
          toastSuccess('Customer updated successfully');
          router.push('/customers');
        },
        onError: (error) => {
          toastError(error?.message || 'Failed to update customer');
        },
      });
    } else {
      createCustomer.mutate(data, {
        onSuccess: () => {
          toastSuccess('Customer created successfully');
          router.push('/customers');
        },
        onError: (error) => {
          toastError(error?.message || 'Failed to create customer');
        },
      });
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-4xl mx-auto pb-10">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/customers">
            <Button variant="outline" size="icon" className="h-8 w-8" type="button">
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h2 className="text-2xl font-semibold tracking-tight">
            {mode === 'create' ? 'Add Customer' : 'Edit Customer'}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" type="button" onClick={() => router.push('/customers')}>
            Discard
          </Button>
          <Button type="submit" disabled={isSubmitting} className="cursor-pointer">
            {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {mode === 'create' ? 'Save Customer' : 'Update Customer'}
          </Button>
        </div>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Customer Information</CardTitle>
            <CardDescription>Enter the personal details of the customer.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="full_name">Full Name *</Label>
                <Input id="full_name" placeholder="e.g. John Doe" {...form.register('full_name')} />
                {form.formState.errors.full_name && (
                  <p className="text-xs text-red-500">{form.formState.errors.full_name.message}</p>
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
                  <p className="text-xs text-red-500">{form.formState.errors.email.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="username">Username *</Label>
                <Input id="username" placeholder="e.g. johndoe" {...form.register('username')} />
                {form.formState.errors.username && (
                  <p className="text-xs text-red-500">{form.formState.errors.username.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number *</Label>
                <Input id="phone" placeholder="e.g. 0123456789" {...form.register('phone')} />
                {form.formState.errors.phone && (
                  <p className="text-xs text-red-500">{form.formState.errors.phone.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="avatar_url">Avatar URL</Label>
              <Input
                id="avatar_url"
                placeholder="https://example.com/avatar.jpg"
                {...form.register('avatar_url')}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Security</CardTitle>
            <CardDescription>
              {mode === 'create'
                ? 'Set a password for the customer account.'
                : 'Leave blank to keep the current password.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="password">Password {mode === 'create' && '*'}</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  {...form.register('password')}
                />
                {form.formState.errors.password && (
                  <p className="text-xs text-red-500">{form.formState.errors.password.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password {mode === 'create' && '*'}</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  {...form.register('confirmPassword')}
                />
                {form.formState.errors.confirmPassword && (
                  <p className="text-xs text-red-500">
                    {form.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}

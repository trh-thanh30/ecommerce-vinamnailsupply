'use client';

import { DiscardButton } from '@/app/components/ui/discard-button';

import {
  useChangeCustomerPassword,
  useCreateCustomer,
  useUpdateCustomerInfo,
} from '@/app/features/customers/hooks/use-customers';
import { useUploadAsset } from '@/app/features/assets/hooks/use-assets';
import {
  type CustomerCreateFormValues,
  type CustomerPasswordFormValues,
  type CustomerUpdateFormValues,
  customerCreateSchema,
  customerPasswordSchema,
  customerUpdateSchema,
} from '@/app/schema/customer.schema';
import {
  CreateCustomerInfoFields,
  EditCustomerInfoFields,
} from '@/app/views/customers/components/CustomerInfoFields';
import {
  ChangePasswordFields,
  CreatePasswordFields,
} from '@/app/views/customers/components/PasswordFields';
import { CustomerOrderHistoryCard } from '@/app/views/customers/components/CustomerOrderHistoryCard';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { ChevronLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

interface CustomerFormViewProps {
  customerId?: string;
  initialData?: Partial<CustomerUpdateFormValues>;
  mode?: 'create' | 'edit';
  isGuestCustomer?: boolean;
}

export function CustomerFormView({
  customerId,
  initialData,
  mode = 'create',
  isGuestCustomer = false,
}: CustomerFormViewProps) {
  const router = useRouter();
  const { success: toastSuccess, error: toastError } = useToast();
  const createCustomer = useCreateCustomer();
  const updateCustomerInfo = useUpdateCustomerInfo(customerId ?? '');
  const changeCustomerPassword = useChangeCustomerPassword(customerId ?? '');
  const uploadAvatar = useUploadAsset({ showSuccessToast: false });
  const [createAvatarFile, setCreateAvatarFile] = useState<File | null>(null);
  const [editAvatarFile, setEditAvatarFile] = useState<File | null>(null);

  const createForm = useForm<CustomerCreateFormValues>({
    resolver: zodResolver(customerCreateSchema),
    defaultValues: {
      email: '',
      username: '',
      full_name: '',
      phone: '',
      password: '',
      confirmPassword: '',
      avatar_url: '',
      customer_tier: 'MEMBER',
      loyalty_enabled: false,
    },
  });

  const infoForm = useForm<CustomerUpdateFormValues>({
    resolver: zodResolver(customerUpdateSchema),
    defaultValues: {
      email: initialData?.email || '',
      username: initialData?.username || '',
      full_name: initialData?.full_name || '',
      phone: initialData?.phone || '',
      avatar_url: initialData?.avatar_url || '',
      customer_tier: initialData?.customer_tier || 'MEMBER',
      loyalty_enabled: initialData?.loyalty_enabled || false,
    },
  });

  const passwordForm = useForm<CustomerPasswordFormValues>({
    resolver: zodResolver(customerPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (mode === 'edit' && initialData) {
      infoForm.reset({
        email: initialData.email || '',
        username: initialData.username || '',
        full_name: initialData.full_name || '',
        phone: initialData.phone || '',
        avatar_url: initialData.avatar_url || '',
        customer_tier: initialData.customer_tier || 'MEMBER',
        loyalty_enabled: initialData.loyalty_enabled || false,
      });
      setEditAvatarFile(null);
    }
  }, [initialData, infoForm, mode]);

  const handleCreate = async (data: CustomerCreateFormValues) => {
    let avatarUrl = data.avatar_url;

    if (createAvatarFile) {
      try {
        const uploaded = await uploadAvatar.mutateAsync({
          file: createAvatarFile,
          params: { type: 'IMAGE', folder: 'avatars' },
        });
        avatarUrl = uploaded.data?.url || avatarUrl;
      } catch {
        return;
      }
    }

    createCustomer.mutate(
      { ...data, avatar_url: avatarUrl },
      {
        onSuccess: () => {
          setCreateAvatarFile(null);
          toastSuccess('Customer created successfully');
          router.push('/customers');
        },
        onError: (error) => {
          toastError(error?.message || 'Failed to create customer');
        },
      },
    );
  };

  const handleInfoUpdate = async (data: CustomerUpdateFormValues) => {
    if (!customerId) return;

    let avatarUrl = data.avatar_url;
    let didChangeAvatar = data.avatar_url !== (initialData?.avatar_url || '');

    if (editAvatarFile) {
      try {
        const uploaded = await uploadAvatar.mutateAsync({
          file: editAvatarFile,
          params: { type: 'IMAGE', folder: 'avatars' },
        });
        avatarUrl = uploaded.data?.url || avatarUrl;
        didChangeAvatar = true;
      } catch {
        return;
      }
    }

    const nextData: CustomerUpdateFormValues = { ...data, avatar_url: avatarUrl };
    const initialValues: CustomerUpdateFormValues = {
      email: initialData?.email || '',
      username: initialData?.username || '',
      full_name: initialData?.full_name || '',
      phone: initialData?.phone || '',
      avatar_url: initialData?.avatar_url || '',
      customer_tier: initialData?.customer_tier || 'MEMBER',
      loyalty_enabled: initialData?.loyalty_enabled || false,
    };
    const payload = Object.fromEntries(
      Object.entries(nextData).filter(([key, value]) => {
        if (value === undefined) return false;
        if (key === 'avatar_url') return didChangeAvatar;
        return value !== initialValues[key as keyof CustomerUpdateFormValues];
      }),
    );

    updateCustomerInfo.mutate(payload, {
      onSuccess: (updatedCustomer) => {
        setEditAvatarFile(null);
        infoForm.reset({
          email: updatedCustomer.email,
          username: updatedCustomer.username,
          full_name: updatedCustomer.user?.full_name || '',
          phone: updatedCustomer.phone,
          avatar_url: updatedCustomer.user?.avatar_url || '',
          customer_tier: updatedCustomer.customer_tier || 'MEMBER',
          loyalty_enabled: updatedCustomer.loyalty_enabled,
        });
        toastSuccess('Customer information updated successfully');
      },
      onError: (error) => {
        toastError(error?.message || 'Failed to update customer information');
      },
    });
  };

  const handlePasswordChange = (data: CustomerPasswordFormValues) => {
    if (!customerId) return;

    changeCustomerPassword.mutate(data, {
      onSuccess: () => {
        passwordForm.reset({
          password: '',
          confirmPassword: '',
        });
        toastSuccess('Customer password updated successfully');
      },
      onError: (error) => {
        toastError(error?.message || 'Failed to update customer password');
      },
    });
  };

  const isCreateMode = mode === 'create';
  const isCreateSubmitting = createCustomer.isPending || uploadAvatar.isPending;
  const isInfoSubmitting = updateCustomerInfo.isPending || uploadAvatar.isPending;
  const isPasswordSubmitting = changeCustomerPassword.isPending;
  const handleDiscard = () => {
    if (isCreateMode) {
      createForm.reset();
      setCreateAvatarFile(null);
    } else {
      infoForm.reset();
      passwordForm.reset();
      setEditAvatarFile(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-full min-w-0 flex-col items-stretch gap-3 lg:flex-1">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="self-start justify-start gap-2 pl-0 has-[>svg]:pl-0"
          >
            <Link href="/customers">
              <ChevronLeft className="h-4 w-4" />
              Back to customers
            </Link>
          </Button>
          <h2 className="w-full min-w-0 text-2xl font-semibold tracking-tight">
            {isCreateMode ? 'Add Customer' : 'Edit Customer'}
          </h2>
        </div>
        {!isCreateMode && (
          <DiscardButton
            isDirty={
              infoForm.formState.isDirty ||
              passwordForm.formState.isDirty ||
              editAvatarFile !== null
            }
            onDiscard={handleDiscard}
            disabled={isInfoSubmitting || isPasswordSubmitting}
            className="w-full sm:w-auto"
          />
        )}
      </div>

      {isCreateMode ? (
        <form onSubmit={createForm.handleSubmit(handleCreate)} className="space-y-6">
          <CreateCustomerInfoFields
            form={createForm}
            avatarFile={createAvatarFile}
            onAvatarFileChange={setCreateAvatarFile}
            isPending={isCreateSubmitting}
          />
          <Card>
            <CardHeader>
              <CardTitle>Security</CardTitle>
              <CardDescription>Set a password for the customer account.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <CreatePasswordFields form={createForm} />
            </CardContent>
          </Card>

          <div className="flex flex-col sm:flex-row justify-end gap-2">
            <DiscardButton
              isDirty={createForm.formState.isDirty || createAvatarFile !== null}
              variant="outline"
              className="flex-1 sm:flex-none"
              onDiscard={handleDiscard}
              disabled={isCreateSubmitting}
            >
              Discard
            </DiscardButton>
            <Button type="submit" className="flex-1 sm:flex-none" disabled={isCreateSubmitting}>
              {isCreateSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Customer
            </Button>
          </div>
        </form>
      ) : (
        <div className="grid gap-6">
          <form onSubmit={infoForm.handleSubmit(handleInfoUpdate)}>
            <EditCustomerInfoFields
              form={infoForm}
              avatarFile={editAvatarFile}
              onAvatarFileChange={setEditAvatarFile}
              isPending={isInfoSubmitting}
              showLoyaltyToggle={!isGuestCustomer}
              footer={
                <Button type="submit" disabled={isInfoSubmitting}>
                  {isInfoSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Update Information
                </Button>
              }
            />
          </form>

          <form onSubmit={passwordForm.handleSubmit(handlePasswordChange)}>
            <Card>
              <CardHeader>
                <CardTitle>Change Password</CardTitle>
                <CardDescription>This form only updates the customer password.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ChangePasswordFields form={passwordForm} />
              </CardContent>
              <CardContent className="pt-0 flex justify-end">
                <Button type="submit" disabled={isPasswordSubmitting}>
                  {isPasswordSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Change Password
                </Button>
              </CardContent>
            </Card>
          </form>

          {customerId ? <CustomerOrderHistoryCard customerId={customerId} /> : null}
        </div>
      )}
    </div>
  );
}

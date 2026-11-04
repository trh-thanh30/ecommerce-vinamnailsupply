'use client';

import { useFormSave } from '@/app/hooks/use-form-save';

import { MobileFormActions } from '@/app/components/ui/mobile-form-actions';
import { useUnsavedChangesGuard } from '@/app/hooks/use-unsaved-changes-guard';
import { DiscardButton, useDiscardConfirmation } from '@/app/components/ui/discard-button';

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
import { useEffect, useRef, useState } from 'react';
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
  const headerActionsRef = useRef<HTMLDivElement>(null);
  const createDirty = createForm.formState.isDirty || createAvatarFile !== null;
  const infoDirty = infoForm.formState.isDirty || editAvatarFile !== null;
  const passwordDirty = passwordForm.formState.isDirty;
  const isPending = isCreateMode ? isCreateSubmitting : isInfoSubmitting || isPasswordSubmitting;
  const isDirty = isCreateMode ? createDirty : infoDirty || passwordDirty;
  const { requestBack } = useUnsavedChangesGuard({
    backHref: '/customers',
    isDirty: isDirty,
    isSubmitting: isPending,
  });
  const saveCreate = useFormSave(
    createDirty,
    isCreateSubmitting,
    createForm.handleSubmit(handleCreate),
    'create',
  );
  const saveInfo = useFormSave(
    infoDirty,
    isInfoSubmitting,
    infoForm.handleSubmit(handleInfoUpdate),
  );
  const savePassword = useFormSave(
    passwordDirty,
    isPasswordSubmitting,
    passwordForm.handleSubmit(handlePasswordChange),
  );

  const handleDiscard = () => {
    createForm.reset();
    setCreateAvatarFile(null);
  };
  const handleInfoDiscard = () => {
    infoForm.reset();
    setEditAvatarFile(null);
  };
  const handlePasswordDiscard = () => passwordForm.reset();
  const { requestDiscard, confirmationDialog } = useDiscardConfirmation(createDirty, handleDiscard);
  const createActions = (
    <>
      <DiscardButton
        isDirty={createDirty}
        onDiscard={handleDiscard}
        disabled={isCreateSubmitting}
      />
      <Button type="submit" form="create-customer-form" disabled={isCreateSubmitting}>
        {isCreateSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Save Customer
      </Button>
    </>
  );

  return (
    <div
      className={
        isCreateMode
          ? 'space-y-6 max-w-4xl mx-auto pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-10'
          : 'space-y-6 max-w-4xl mx-auto pb-10'
      }
    >
      {confirmationDialog}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-full min-w-0 flex-col items-stretch gap-3 lg:flex-1">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="self-start justify-start gap-2 pl-0 has-[>svg]:pl-0"
          >
            <Link
              href="/customers"
              onNavigate={(event) => {
                event.preventDefault();
                requestBack();
              }}
            >
              <ChevronLeft className="h-4 w-4" />
              Back to customers
            </Link>
          </Button>
          <h2 className="w-full min-w-0 text-2xl font-semibold tracking-tight">
            {isCreateMode ? 'Add Customer' : 'Edit Customer'}
          </h2>
        </div>
        {isCreateMode && (
          <div ref={headerActionsRef} className="flex flex-col gap-2 sm:flex-row">
            {createActions}
          </div>
        )}
      </div>

      {isCreateMode ? (
        <form id="create-customer-form" onSubmit={saveCreate} className="space-y-6">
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
        </form>
      ) : (
        <div className="grid gap-6">
          <form onSubmit={saveInfo}>
            <EditCustomerInfoFields
              form={infoForm}
              avatarFile={editAvatarFile}
              onAvatarFileChange={setEditAvatarFile}
              isPending={isInfoSubmitting}
              showLoyaltyToggle={!isGuestCustomer}
              footer={
                <div className="flex w-full flex-nowrap items-center justify-end gap-2">
                  <DiscardButton
                    isDirty={infoDirty}
                    onDiscard={handleInfoDiscard}
                    disabled={isInfoSubmitting}
                    className="shrink-0 px-2 sm:px-4"
                  />
                  <Button
                    type="submit"
                    disabled={isInfoSubmitting}
                    className="min-w-0 px-2 sm:px-4"
                  >
                    {isInfoSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Update Information
                  </Button>
                </div>
              }
            />
          </form>

          <form onSubmit={savePassword}>
            <Card>
              <CardHeader>
                <CardTitle>Change Password</CardTitle>
                <CardDescription>This form only updates the customer password.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ChangePasswordFields form={passwordForm} />
              </CardContent>
              <CardContent className="pt-0 flex flex-nowrap items-center justify-end gap-2">
                <DiscardButton
                  isDirty={passwordDirty}
                  onDiscard={handlePasswordDiscard}
                  disabled={isPasswordSubmitting}
                  className="shrink-0 px-2 sm:px-4"
                />
                <Button
                  type="submit"
                  disabled={isPasswordSubmitting}
                  className="min-w-0 px-2 sm:px-4"
                >
                  {isPasswordSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Change Password
                </Button>
              </CardContent>
            </Card>
          </form>

          {customerId ? <CustomerOrderHistoryCard customerId={customerId} /> : null}
        </div>
      )}
      {isCreateMode && (
        <MobileFormActions
          actionsRef={headerActionsRef}
          isDirty={createDirty}
          canSave={true}
          isSubmitting={isCreateSubmitting}
          onBack={requestBack}
          onDiscard={requestDiscard}
          onSave={() => {
            void saveCreate();
          }}
          saveLabel="Save"
          backLabel="Back to customers"
        />
      )}
    </div>
  );
}

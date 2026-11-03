'use client';

import { useFormSave } from '@/app/hooks/use-form-save';

import {
  storefrontGeneralSettingSchema,
  type StorefrontGeneralSettingFormValues,
} from '@/app/schema/settings.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { type StorefrontSetting } from '@repo/shared';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useUnsavedChangesGuard } from '@/app/hooks/use-unsaved-changes-guard';
import { SettingsSaveBar } from './SettingsSaveBar';
import { StorefrontFooterSection } from './StorefrontFooterSection';
import { StorefrontHeaderSection } from './StorefrontHeaderSection';
import { StorefrontProductMetricsSection } from './StorefrontProductMetricsSection';
import { getStorefrontGeneralDefaultValues } from './storefront-setting-form.utils';

interface StorefrontSettingFormProps {
  setting?: StorefrontSetting;
  isLoading: boolean;
  isPending: boolean;
  savedAt?: number;
  onSubmit: (data: StorefrontGeneralSettingFormValues) => void;
}

export function StorefrontSettingForm({
  setting,
  isLoading,
  isPending,
  savedAt,
  onSubmit,
}: StorefrontSettingFormProps) {
  const form = useForm<StorefrontGeneralSettingFormValues>({
    resolver: zodResolver(storefrontGeneralSettingSchema),
    defaultValues: getStorefrontGeneralDefaultValues(setting),
  });
  const disabled = isLoading || isPending;
  const isDirty = form.formState.isDirty;

  useUnsavedChangesGuard({ isDirty, isSubmitting: isPending });

  useEffect(() => {
    form.reset(getStorefrontGeneralDefaultValues(setting));
  }, [form, setting]);

  const handleSave = useFormSave(isDirty, isLoading || isPending, form.handleSubmit(onSubmit));

  return (
    <form
      id="storefront-form"
      onSubmit={handleSave}
      className={isDirty || isPending ? 'space-y-6 pb-28' : 'space-y-6'}
    >
      <SettingsSaveBar
        formId="storefront-form"
        isDirty={isDirty}
        isPending={isPending}
        isLoading={isLoading}
        onDiscard={() => form.reset(getStorefrontGeneralDefaultValues(setting))}
        saveLabel="Save storefront"
        savedAt={savedAt}
      />

      <StorefrontHeaderSection form={form} disabled={disabled} />
      <StorefrontProductMetricsSection form={form} disabled={disabled} />
      <StorefrontFooterSection form={form} disabled={disabled} />
    </form>
  );
}

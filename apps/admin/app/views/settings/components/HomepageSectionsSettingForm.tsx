'use client';

import { useUnsavedChangesWarning } from '@/app/hooks/use-unsaved-changes-warning';
import {
  homepageSectionsSettingSchema,
  type HomepageSectionsSettingFormValues,
} from '@/app/schema/settings.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { type StorefrontSetting } from '@repo/shared';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { HomepageProductSectionsSection } from './HomepageProductSectionsSection';
import { SettingsSaveBar } from './SettingsSaveBar';
import { getHomepageSectionsDefaultValues } from './storefront-setting-form.utils';

interface HomepageSectionsSettingFormProps {
  setting?: StorefrontSetting;
  isLoading: boolean;
  isPending: boolean;
  savedAt?: number;
  onSubmit: (data: HomepageSectionsSettingFormValues) => void;
}

export function HomepageSectionsSettingForm({
  setting,
  isLoading,
  isPending,
  savedAt,
  onSubmit,
}: HomepageSectionsSettingFormProps) {
  const form = useForm<HomepageSectionsSettingFormValues>({
    resolver: zodResolver(homepageSectionsSettingSchema),
    defaultValues: getHomepageSectionsDefaultValues(setting),
  });
  const isDirty = form.formState.isDirty;

  useUnsavedChangesWarning(isDirty);

  useEffect(() => {
    form.reset(getHomepageSectionsDefaultValues(setting));
  }, [form, setting]);

  return (
    <form
      id="homepage-sections-form"
      onSubmit={form.handleSubmit(onSubmit)}
      className={isDirty || isPending ? 'space-y-6 pb-28' : 'space-y-6'}
    >
      <SettingsSaveBar
        formId="homepage-sections-form"
        isDirty={isDirty}
        isPending={isPending}
        isLoading={isLoading}
        onDiscard={() => form.reset(getHomepageSectionsDefaultValues(setting))}
        saveLabel="Save sections"
        savedAt={savedAt}
      />
      <HomepageProductSectionsSection
        form={form}
        persistedSections={getHomepageSectionsDefaultValues(setting).homepage_product_sections}
        disabled={isLoading || isPending}
      />
    </form>
  );
}

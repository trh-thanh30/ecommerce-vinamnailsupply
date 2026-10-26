'use client';

import {
  storefrontSettingSchema,
  type StorefrontSettingFormValues,
} from '@/app/schema/settings.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { type StorefrontSetting } from '@repo/shared';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { StorefrontFooterSection } from './StorefrontFooterSection';
import { StorefrontHeaderSection } from './StorefrontHeaderSection';
import { HomepageProductSectionsSection } from './HomepageProductSectionsSection';
import { getDefaultValues } from './storefront-setting-form.utils';

interface StorefrontSettingFormProps {
  setting?: StorefrontSetting;
  isLoading: boolean;
  isPending: boolean;
  onSubmit: (data: StorefrontSettingFormValues) => void;
}

export function StorefrontSettingForm({
  setting,
  isLoading,
  isPending,
  onSubmit,
}: StorefrontSettingFormProps) {
  const form = useForm<StorefrontSettingFormValues>({
    resolver: zodResolver(storefrontSettingSchema),
    defaultValues: getDefaultValues(setting),
  });
  const disabled = isLoading || isPending;

  useEffect(() => {
    form.reset(getDefaultValues(setting));
  }, [form, setting]);

  return (
    <form id="storefront-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <HomepageProductSectionsSection form={form} disabled={disabled} />
      <StorefrontHeaderSection form={form} disabled={disabled} />
      <StorefrontFooterSection form={form} disabled={disabled} />
    </form>
  );
}

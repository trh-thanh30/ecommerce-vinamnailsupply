'use client';

import {
  storefrontSettingSchema,
  type StorefrontSettingFormValues,
} from '@/app/schema/settings.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { type StorefrontSetting } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Save } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { StorefrontFooterSection } from './StorefrontFooterSection';
import { StorefrontHeaderSection } from './StorefrontHeaderSection';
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
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <StorefrontHeaderSection form={form} disabled={disabled} />
      <StorefrontFooterSection form={form} disabled={disabled} />

      <div className="flex justify-end">
        <Button type="submit" disabled={disabled}>
          <Save className="mr-2 h-4 w-4" />
          {isPending ? 'Saving...' : 'Save Storefront Settings'}
        </Button>
      </div>
    </form>
  );
}

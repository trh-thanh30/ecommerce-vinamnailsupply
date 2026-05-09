'use client';

import {
  useStorefrontSetting,
  useUpdateStorefrontSetting,
} from '@/app/features/settings/hooks/use-settings';
import { type StorefrontSettingFormValues } from '@/app/schema/settings.schema';
import { useToast } from '@repo/shared';
import { SettingsPageHeader } from './components/SettingsPageHeader';
import { StorefrontSettingForm } from './components/StorefrontSettingForm';

export function StorefrontSettingsView() {
  const { data: storefrontSetting, isLoading } = useStorefrontSetting();
  const updateStorefrontSetting = useUpdateStorefrontSetting();
  const toast = useToast();

  const handleSubmit = async (data: StorefrontSettingFormValues) => {
    try {
      await updateStorefrontSetting.mutateAsync(data);
      toast.success('Storefront settings updated successfully');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to update storefront settings';
      toast.error(message);
    }
  };

  return (
    <div className="mx-auto max-w-8xl space-y-6">
      <SettingsPageHeader
        title="Storefront Setting"
        description="Configure homepage product counts, header categories, and footer content."
        guide="storefront"
      />

      <StorefrontSettingForm
        setting={storefrontSetting}
        isLoading={isLoading}
        isPending={updateStorefrontSetting.isPending}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

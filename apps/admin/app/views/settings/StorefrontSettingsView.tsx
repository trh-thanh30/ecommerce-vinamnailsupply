'use client';

import {
  useStorefrontSetting,
  useUpdateStorefrontSetting,
} from '@/app/features/settings/hooks/use-settings';
import { type StorefrontGeneralSettingFormValues } from '@/app/schema/settings.schema';
import { type UpdateStorefrontSettingPayload, useToast } from '@repo/shared';
import { SettingsPageHeader } from './components/SettingsPageHeader';
import { StorefrontSettingForm } from './components/StorefrontSettingForm';

export function StorefrontSettingsView() {
  const { data: storefrontSetting, isLoading } = useStorefrontSetting();
  const updateStorefrontSetting = useUpdateStorefrontSetting();
  const toast = useToast();

  const handleSubmit = async (data: StorefrontGeneralSettingFormValues) => {
    try {
      const generalSettings = {
        show_product_views: data.show_product_views,
        show_products_sold: data.show_products_sold,
        header_category_ids: data.header_category_ids,
        hero_banners: data.hero_banners,
        campaign_banners: data.campaign_banners,
        mini_banners: data.mini_banners,
        footer_config: data.footer_config,
      } satisfies UpdateStorefrontSettingPayload;
      await updateStorefrontSetting.mutateAsync(generalSettings);
      toast.success('Storefront settings updated successfully');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to update storefront settings';
      toast.error(message);
    }
  };
  const isPending = updateStorefrontSetting.isPending;

  return (
    <div className="mx-auto max-w-8xl space-y-6">
      <SettingsPageHeader
        title="Storefront Setting"
        description="Configure storefront navigation, product cards, and footer content."
        guide="storefront"
      />

      <StorefrontSettingForm
        setting={storefrontSetting}
        isLoading={isLoading}
        isPending={isPending}
        savedAt={updateStorefrontSetting.isSuccess ? updateStorefrontSetting.submittedAt : 0}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

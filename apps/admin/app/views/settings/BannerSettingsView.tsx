'use client';

import {
  useStorefrontSetting,
  useUpdateStorefrontHeroBanners,
} from '@/app/features/settings/hooks/use-settings';
import { type StorefrontHeroBanner, useToast } from '@repo/shared';
import { SettingsPageHeader } from './components/SettingsPageHeader';
import { StorefrontBannerForm } from './components/StorefrontBannerForm';

export function BannerSettingsView() {
  const { data: storefrontSetting, isLoading } = useStorefrontSetting();
  const updateStorefrontHeroBanners = useUpdateStorefrontHeroBanners();
  const toast = useToast();

  const handleBannerSubmit = async (heroBanners: StorefrontHeroBanner[]) => {
    try {
      await updateStorefrontHeroBanners.mutateAsync({ hero_banners: heroBanners });
      toast.success('Storefront banners updated successfully');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to update storefront banners';
      toast.error(message);
    }
  };

  return (
    <div className="mx-auto max-w-8xl space-y-6">
      <SettingsPageHeader
        title="Banner Setting"
        description="Upload and manage storefront homepage hero banners."
      />

      <StorefrontBannerForm
        banners={storefrontSetting?.hero_banners}
        isLoading={isLoading}
        isPending={updateStorefrontHeroBanners.isPending}
        onSubmit={handleBannerSubmit}
      />
    </div>
  );
}

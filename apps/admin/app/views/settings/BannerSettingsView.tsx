'use client';

import {
  useStorefrontSetting,
  useUpdateStorefrontHeroBanners,
  useUpdateStorefrontSetting,
} from '@/app/features/settings/hooks/use-settings';
import {
  type StorefrontCampaignBanner,
  type StorefrontHeroBanner,
  type StorefrontMiniBanner,
  useToast,
} from '@repo/shared';
import { SettingsPageHeader } from './components/SettingsPageHeader';
import { StorefrontBannerForm } from './components/StorefrontBannerForm';
import { StorefrontCampaignBannerForm } from './components/StorefrontCampaignBannerForm';
import { StorefrontMiniBannerForm } from './components/StorefrontMiniBannerForm';

export function BannerSettingsView() {
  const { data: storefrontSetting, isLoading } = useStorefrontSetting();
  const updateStorefrontHeroBanners = useUpdateStorefrontHeroBanners();
  const updateStorefrontSetting = useUpdateStorefrontSetting();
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

  const handleCampaignSubmit = async (campaignBanners: StorefrontCampaignBanner[]) => {
    try {
      await updateStorefrontSetting.mutateAsync({ campaign_banners: campaignBanners });
      toast.success('Campaign banners updated successfully');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update campaign banners';
      toast.error(message);
    }
  };

  const handleMiniBannerSubmit = async (miniBanners: StorefrontMiniBanner[]) => {
    try {
      await updateStorefrontSetting.mutateAsync({ mini_banners: miniBanners });
      toast.success('Mini banners updated successfully');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update mini banners';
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

      <StorefrontCampaignBannerForm
        banners={storefrontSetting?.campaign_banners}
        isLoading={isLoading}
        isPending={updateStorefrontSetting.isPending}
        onSubmit={handleCampaignSubmit}
      />

      <StorefrontMiniBannerForm
        banners={storefrontSetting?.mini_banners}
        isLoading={isLoading}
        isPending={updateStorefrontSetting.isPending}
        onSubmit={handleMiniBannerSubmit}
      />
    </div>
  );
}

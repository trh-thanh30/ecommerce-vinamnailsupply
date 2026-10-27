'use client';

import {
  useStorefrontSetting,
  useReplaceHomepageProductSectionProducts,
  useUpdateHomepageProductSection,
  useUpdateStorefrontSetting,
} from '@/app/features/settings/hooks/use-settings';
import { type StorefrontSettingFormValues } from '@/app/schema/settings.schema';
import { type UpdateStorefrontSettingPayload, useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Save } from 'lucide-react';
import { SettingsPageHeader } from './components/SettingsPageHeader';
import { StorefrontSettingForm } from './components/StorefrontSettingForm';

export function StorefrontSettingsView() {
  const { data: storefrontSetting, isLoading } = useStorefrontSetting();
  const updateStorefrontSetting = useUpdateStorefrontSetting();
  const updateHomepageProductSection = useUpdateHomepageProductSection();
  const replaceHomepageProductSectionProducts = useReplaceHomepageProductSectionProducts();
  const toast = useToast();

  const handleSubmit = async (data: StorefrontSettingFormValues) => {
    try {
      const { homepage_product_sections: sections, ...storefrontPayload } = data;
      const changedSections = sections.filter((section) => {
        const original = storefrontSetting?.homepage_product_sections.find(
          (candidate) => candidate.id === section.id,
        );

        return (
          !original ||
          original.title !== section.title ||
          original.product_limit !== section.product_limit ||
          original.is_active !== section.is_active
        );
      });
      const sectionsWithChangedProducts = sections.filter((section) => {
        const original = storefrontSetting?.homepage_product_sections.find(
          (candidate) => candidate.id === section.id,
        );
        return (
          !original ||
          original.selected_product_ids.join(',') !== section.selected_product_ids.join(',')
        );
      });

      await Promise.all([
        updateStorefrontSetting.mutateAsync(
          storefrontPayload satisfies UpdateStorefrontSettingPayload,
        ),
        ...changedSections.map((section) =>
          updateHomepageProductSection.mutateAsync({
            id: section.id,
            payload: {
              title: section.title,
              product_limit: section.product_limit,
              is_active: section.is_active,
            },
          }),
        ),
        ...sectionsWithChangedProducts.map((section) =>
          replaceHomepageProductSectionProducts.mutateAsync({
            id: section.id,
            payload: { product_ids: section.selected_product_ids },
          }),
        ),
      ]);
      toast.success('Storefront settings updated successfully');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to update storefront settings';
      toast.error(message);
    }
  };
  const isPending =
    updateStorefrontSetting.isPending ||
    updateHomepageProductSection.isPending ||
    replaceHomepageProductSectionProducts.isPending;

  return (
    <div className="mx-auto max-w-8xl space-y-6">
      <SettingsPageHeader
        title="Storefront Setting"
        description="Configure homepage product counts, header categories, and footer content."
        guide="storefront"
      >
        <Button
          type="submit"
          form="storefront-form"
          className="w-full justify-center gap-2 sm:w-auto"
          disabled={isPending || isLoading}
        >
          <Save className="h-4 w-4" />
          {isPending ? 'Saving...' : 'Save Storefront'}
        </Button>
      </SettingsPageHeader>

      <StorefrontSettingForm
        setting={storefrontSetting}
        isLoading={isLoading}
        isPending={isPending}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

'use client';

import {
  useCreateHomepageProductSection,
  useDeleteHomepageProductSection,
  useReorderHomepageProductSections,
  useStorefrontSetting,
  useReplaceHomepageProductSectionProducts,
  useUpdateHomepageProductSection,
  useUpdateHomepageProductSectionSource,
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
  const createHomepageProductSection = useCreateHomepageProductSection();
  const deleteHomepageProductSection = useDeleteHomepageProductSection();
  const reorderHomepageProductSections = useReorderHomepageProductSections();
  const replaceHomepageProductSectionProducts = useReplaceHomepageProductSectionProducts();
  const updateHomepageProductSectionSource = useUpdateHomepageProductSectionSource();
  const toast = useToast();

  const handleSubmit = async (data: StorefrontSettingFormValues) => {
    try {
      const { homepage_product_sections: sections, ...storefrontPayload } = data;
      const newSections = sections.filter(
        (section) =>
          !storefrontSetting?.homepage_product_sections.some(
            (candidate) => candidate.id === section.id,
          ),
      );
      const deletedCustomSections =
        storefrontSetting?.homepage_product_sections.filter(
          (section) =>
            section.fallback_strategy === 'NONE' &&
            !sections.some((candidate) => candidate.id === section.id),
        ) ?? [];
      const submittedExistingIds = sections
        .filter((section) =>
          storefrontSetting?.homepage_product_sections.some(
            (candidate) => candidate.id === section.id,
          ),
        )
        .map(({ id }) => id);
      const retainedOriginalIds =
        storefrontSetting?.homepage_product_sections
          .filter((section) => sections.some((candidate) => candidate.id === section.id))
          .map(({ id }) => id) ?? [];
      const orderChanged =
        newSections.length > 0 ||
        deletedCustomSections.length > 0 ||
        submittedExistingIds.join(',') !== retainedOriginalIds.join(',');
      const changedSections = sections.filter((section) => {
        const original = storefrontSetting?.homepage_product_sections.find(
          (candidate) => candidate.id === section.id,
        );

        return (
          original &&
          (original.title !== section.title ||
            original.product_limit !== section.product_limit ||
            original.is_active !== section.is_active)
        );
      });
      const sectionsWithChangedProducts = sections.filter((section) => {
        const original = storefrontSetting?.homepage_product_sections.find(
          (candidate) => candidate.id === section.id,
        );
        if (!original) return false;

        return (
          section.selection_mode === 'MANUAL' &&
          (original.selection_mode !== 'MANUAL' ||
            original.selected_product_ids.join(',') !== section.selected_product_ids.join(','))
        );
      });
      const sectionsWithChangedSource = sections.filter((section) => {
        if (section.selection_mode === 'MANUAL') return false;
        const original = storefrontSetting?.homepage_product_sections.find(
          (candidate) => candidate.id === section.id,
        );
        if (!original) return false;

        return (
          original.selection_mode !== section.selection_mode ||
          (section.selection_mode === 'CATEGORY' &&
            (original.category_id !== section.category_id ||
              original.category_sort !== section.category_sort ||
              original.include_descendants !== section.include_descendants))
        );
      });

      await updateStorefrontSetting.mutateAsync(
        storefrontPayload satisfies UpdateStorefrontSettingPayload,
      );
      const createdSectionIds = new Map<string, string>();
      for (const section of newSections) {
        const createdSection = await createHomepageProductSection.mutateAsync({
          title: section.title,
          selection_mode: section.selection_mode === 'CATEGORY' ? 'CATEGORY' : 'MANUAL',
          category_id: section.category_id,
          category_sort: section.category_sort,
          include_descendants: section.include_descendants,
          product_limit: section.product_limit,
          is_active: section.is_active,
          selected_product_ids: section.selected_product_ids,
        });
        createdSectionIds.set(section.id, createdSection.id);
      }

      await Promise.all([
        ...deletedCustomSections.map((section) =>
          deleteHomepageProductSection.mutateAsync(section.id),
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
        ...sectionsWithChangedSource.map((section) =>
          updateHomepageProductSectionSource.mutateAsync({
            id: section.id,
            payload:
              section.selection_mode === 'CATEGORY'
                ? {
                    selection_mode: 'CATEGORY',
                    category_id: section.category_id ?? '',
                    category_sort: section.category_sort,
                    include_descendants: section.include_descendants,
                  }
                : { selection_mode: 'DEFAULT_ALGORITHM' },
          }),
        ),
      ]);
      if (orderChanged) {
        await reorderHomepageProductSections.mutateAsync({
          section_ids: sections.map((section) => createdSectionIds.get(section.id) ?? section.id),
        });
      }
      toast.success('Storefront settings updated successfully');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to update storefront settings';
      toast.error(message);
    }
  };
  const isPending =
    updateStorefrontSetting.isPending ||
    createHomepageProductSection.isPending ||
    deleteHomepageProductSection.isPending ||
    reorderHomepageProductSections.isPending ||
    updateHomepageProductSection.isPending ||
    replaceHomepageProductSectionProducts.isPending ||
    updateHomepageProductSectionSource.isPending;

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

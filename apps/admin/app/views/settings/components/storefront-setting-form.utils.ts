import {
  type HomepageSectionsSettingFormValues,
  type StorefrontGeneralSettingFormValues,
  type StorefrontSettingFormValues,
} from '@/app/schema/settings.schema';
import {
  DEFAULT_HOMEPAGE_PRODUCT_SECTIONS,
  DEFAULT_STOREFRONT_SETTING_VALUES,
  type StorefrontSetting,
  type StorefrontSocialLink,
} from '@repo/shared';
import { type FieldValues, type UseFormReturn } from 'react-hook-form';

export const SOCIAL_PLATFORMS: StorefrontSocialLink['platform'][] = [
  'instagram',
  'facebook',
  'twitter',
  'youtube',
];

export function getDefaultValues(setting?: StorefrontSetting): StorefrontSettingFormValues {
  const values = setting ?? DEFAULT_STOREFRONT_SETTING_VALUES;
  const homepageProductSections = (
    setting?.homepage_product_sections?.length
      ? setting.homepage_product_sections
      : DEFAULT_HOMEPAGE_PRODUCT_SECTIONS
  )
    .sort((left, right) => left.position - right.position)
    .map((section) => ({
      id: section.id,
      title: section.title,
      fallback_strategy: section.fallback_strategy,
      selection_mode: section.selection_mode,
      category_id: section.category_id,
      category_sort: section.category_sort,
      include_descendants: section.include_descendants,
      product_limit: section.product_limit,
      is_active: section.is_active,
      pinned_product_ids: section.pinned_product_ids,
      excluded_product_ids: section.excluded_product_ids,
    }));

  return {
    homepage_product_sections: homepageProductSections,
    show_product_views:
      values.show_product_views ?? DEFAULT_STOREFRONT_SETTING_VALUES.show_product_views,
    show_products_sold:
      values.show_products_sold ?? DEFAULT_STOREFRONT_SETTING_VALUES.show_products_sold,
    header_category_ids: values.header_category_ids,
    hero_banners: values.hero_banners?.length
      ? values.hero_banners
      : DEFAULT_STOREFRONT_SETTING_VALUES.hero_banners,
    campaign_banners: values.campaign_banners?.length
      ? values.campaign_banners
      : DEFAULT_STOREFRONT_SETTING_VALUES.campaign_banners,
    mini_banners: values.mini_banners?.length
      ? values.mini_banners
      : DEFAULT_STOREFRONT_SETTING_VALUES.mini_banners,
    footer_config: {
      ...DEFAULT_STOREFRONT_SETTING_VALUES.footer_config,
      ...values.footer_config,
      explore_links: values.footer_config.explore_links.length
        ? values.footer_config.explore_links
        : DEFAULT_STOREFRONT_SETTING_VALUES.footer_config.explore_links,
      business_hours: values.footer_config.business_hours.length
        ? values.footer_config.business_hours
        : DEFAULT_STOREFRONT_SETTING_VALUES.footer_config.business_hours,
      social_links: SOCIAL_PLATFORMS.map((platform) => {
        return (
          values.footer_config.social_links.find((link) => link.platform === platform) ??
          DEFAULT_STOREFRONT_SETTING_VALUES.footer_config.social_links.find(
            (link) => link.platform === platform,
          )!
        );
      }),
    },
  };
}

export function getHomepageSectionsDefaultValues(
  setting?: StorefrontSetting,
): HomepageSectionsSettingFormValues {
  return {
    homepage_product_sections: getDefaultValues(setting).homepage_product_sections,
  };
}

export function getStorefrontGeneralDefaultValues(
  setting?: StorefrontSetting,
): StorefrontGeneralSettingFormValues {
  const values = getDefaultValues(setting);
  return {
    show_product_views: values.show_product_views,
    show_products_sold: values.show_products_sold,
    header_category_ids: values.header_category_ids,
    hero_banners: values.hero_banners,
    campaign_banners: values.campaign_banners,
    mini_banners: values.mini_banners,
    footer_config: values.footer_config,
  };
}

export function fieldError<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  name: string,
) {
  const parts = name.split('.');
  let current: unknown = form.formState.errors;
  for (const part of parts) {
    current =
      current && typeof current === 'object'
        ? (current as Record<string, unknown>)[part]
        : undefined;
  }
  return current &&
    typeof current === 'object' &&
    'message' in current &&
    typeof current.message === 'string'
    ? current.message
    : undefined;
}

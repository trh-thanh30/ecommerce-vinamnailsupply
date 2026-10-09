import { StorefrontSettingFormValues } from '@/app/schema/settings.schema';
import {
  DEFAULT_STOREFRONT_SETTING_VALUES,
  type StorefrontSetting,
  type StorefrontSocialLink,
} from '@repo/shared';
import { type useForm } from 'react-hook-form';

export const SOCIAL_PLATFORMS: StorefrontSocialLink['platform'][] = [
  'instagram',
  'facebook',
  'twitter',
  'youtube',
];

export function getDefaultValues(setting?: StorefrontSetting): StorefrontSettingFormValues {
  const values = setting ?? DEFAULT_STOREFRONT_SETTING_VALUES;

  return {
    home_best_sellers_limit: values.home_best_sellers_limit,
    home_latest_products_limit: values.home_latest_products_limit,
    home_most_viewed_limit: values.home_most_viewed_limit,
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

export function fieldError(
  form: ReturnType<typeof useForm<StorefrontSettingFormValues>>,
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

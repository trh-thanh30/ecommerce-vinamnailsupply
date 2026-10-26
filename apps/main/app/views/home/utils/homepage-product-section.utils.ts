import {
  DEFAULT_HOMEPAGE_PRODUCT_SECTIONS,
  type HomepageProductSection,
  type HomepageProductSectionFallback,
  type StorefrontSetting,
} from '@repo/shared';

export function resolveHomepageProductSection(
  setting: StorefrontSetting | undefined,
  fallback: HomepageProductSectionFallback,
  legacyLimit: number,
): HomepageProductSection {
  const configuredSection = setting?.homepage_product_sections?.find(
    (section) => section.fallback_strategy === fallback,
  );

  if (configuredSection) {
    return configuredSection;
  }

  const defaultSection = DEFAULT_HOMEPAGE_PRODUCT_SECTIONS.find(
    (section) => section.fallback_strategy === fallback,
  );

  if (!defaultSection) {
    throw new Error(`Missing default homepage product section for ${fallback}`);
  }

  return { ...defaultSection, product_limit: legacyLimit };
}

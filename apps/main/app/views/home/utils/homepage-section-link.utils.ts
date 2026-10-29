import type { HomepageProductSection } from '@repo/shared';

export function isHomepageSectionAvailable(section: HomepageProductSection): boolean {
  if (section.selection_mode !== 'CATEGORY') return true;
  if (!section.category_id) return false;
  if (!section.category) return true;
  return section.category.is_active && !section.category.is_deleted;
}

export function resolveHomepageSectionActionHref(
  section: HomepageProductSection,
  fallbackHref?: string,
): string | undefined {
  if (section.selection_mode !== 'CATEGORY') return fallbackHref;
  if (!isHomepageSectionAvailable(section) || !section.category) return undefined;

  return section.category.parent_slug
    ? `/product-category/${section.category.parent_slug}/${section.category.slug}`
    : `/product-category/${section.category.slug}`;
}

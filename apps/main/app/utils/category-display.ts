import { type Category } from '@repo/shared';

export const DEFAULT_CATEGORY_DESCRIPTION =
  'Explore professional nail supplies and salon essentials.';

export function stripDisplayText(value: string) {
  return value
    .replace(/\[[^\]]+\]/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function hasLegacyCategoryMarkup(value: string) {
  return /ux_product_categories|shop_main_cats_brands|\[divider/i.test(value);
}

export function isVisibleCategory(category: Category | null): category is Category {
  return Boolean(
    category &&
    category.is_active &&
    !category.is_deleted &&
    category.name.toLowerCase() !== 'uncategorized' &&
    category.name.toLowerCase() !== 'see all categories',
  );
}

export function getCategoryDisplayDescription(category: Category) {
  if (category.description && !hasLegacyCategoryMarkup(category.description)) {
    return stripDisplayText(category.description) || DEFAULT_CATEGORY_DESCRIPTION;
  }

  const productCount = category._count?.products;
  if (typeof productCount === 'number' && productCount > 0) {
    return `${productCount} products available.`;
  }

  return DEFAULT_CATEGORY_DESCRIPTION;
}

export function flattenCategoryOptions(categories: Category[]): Array<{
  label: string;
  value: string;
}> {
  return categories.flatMap((category) => {
    if (!isVisibleCategory(category)) {
      return [];
    }

    return [
      { label: category.name, value: category.id },
      ...flattenCategoryOptions(category.children ?? []),
    ];
  });
}

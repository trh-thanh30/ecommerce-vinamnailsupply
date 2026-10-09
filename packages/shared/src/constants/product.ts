export const ProductStatuses = ['ACTIVE', 'INACTIVE', 'DRAFT'] as const;
export type ProductStatus = (typeof ProductStatuses)[number];

export const MAX_PRODUCT_IMAGES = 20;

export const ProductSortingFields = ['created_at', 'name', 'base_price', 'view_count'] as const;

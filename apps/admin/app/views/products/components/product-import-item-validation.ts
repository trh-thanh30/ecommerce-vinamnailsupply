import type { ProductImportProductDraft } from '@/app/features/product-import/api/product-import.api';

type PricingField = 'base_price' | 'sale_price' | 'wholesale_price' | 'cost_price';
type InventoryField = 'quantity' | 'min_quantity';
type ShippingField = 'parcel_type' | 'weight' | 'length' | 'width' | 'height';

export type ProductImportPricingErrors = Partial<Record<PricingField, string>>;
export type ProductImportInventoryErrors = Partial<Record<InventoryField, string>>;
export type ProductImportShippingErrors = Partial<Record<ShippingField, string>>;

export function getShippingValidationErrors(
  product: ProductImportProductDraft,
): ProductImportShippingErrors {
  const errors: ProductImportShippingErrors = {};
  const isPhysical = product.is_physical !== false;
  const requiresWeight =
    isPhysical && (product.is_liquid || product.is_flammable || product.is_big_size);

  if (!requiresWeight) return errors;

  const hasWeight = Number(product.weight ?? 0) > 0;

  if (!hasWeight) {
    errors.weight = 'Weight is required for liquid, flammable, or big size products.';
  }

  return errors;
}

export function getInventoryValidationErrors(
  product: ProductImportProductDraft,
): ProductImportInventoryErrors {
  const errors: ProductImportInventoryErrors = {};

  if (product.is_tracking !== true) return errors;

  if (product.quantity === undefined || product.quantity === null) {
    errors.quantity = 'Stock quantity is required when tracking is enabled.';
  }

  if (product.min_quantity === undefined || product.min_quantity === null) {
    errors.min_quantity = 'Low stock threshold is required when tracking is enabled.';
  }

  return errors;
}

export function getPricingValidationErrors(
  product: ProductImportProductDraft,
): ProductImportPricingErrors {
  const errors: ProductImportPricingErrors = {};

  if (product.base_price === undefined || product.base_price === null) {
    errors.base_price = 'Base price is required.';
  } else if (product.base_price < 0) {
    errors.base_price = 'Base price must be at least 0.';
  }

  if (product.sale_price !== undefined && product.sale_price < 0) {
    errors.sale_price = 'Sale price must be at least 0.';
  }

  if (product.wholesale_price !== undefined && product.wholesale_price < 0) {
    errors.wholesale_price = 'Wholesale price must be at least 0.';
  }

  if (
    product.wholesale_price !== undefined &&
    product.base_price !== undefined &&
    product.wholesale_price >= product.base_price
  ) {
    errors.wholesale_price = 'Wholesale price must be lower than base price.';
  }

  if (product.cost_price !== undefined && product.cost_price < 0) {
    errors.cost_price = 'Cost price must be at least 0.';
  }

  return errors;
}

export function getFirstValidationField(
  pricingErrors: ProductImportPricingErrors,
  inventoryErrors: ProductImportInventoryErrors,
  shippingErrors: ProductImportShippingErrors,
) {
  const fieldOrder = [
    'base_price',
    'sale_price',
    'wholesale_price',
    'cost_price',
    'quantity',
    'min_quantity',
    'parcel_type',
    'weight',
    'length',
    'width',
    'height',
  ] as const;
  const errors = { ...pricingErrors, ...inventoryErrors, ...shippingErrors };

  return fieldOrder.find((field) => Boolean(errors[field]));
}

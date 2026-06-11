import type { Product } from '@/app/features/products/api/product.api';
import type { ProductFormValues } from '@/app/schema/product.schema';

export function mapProductToFormValues(product: Product): Partial<ProductFormValues> {
  const parcelType =
    product.parcel_type === 'LETTER' ||
    product.parcel_type === 'LARGE_LETTER' ||
    product.parcel_type === 'SMALL_PARCEL'
      ? product.parcel_type
      : undefined;

  return {
    name: product.name,
    sku: product.sku || undefined,
    barcode: product.barcode || undefined,
    description: product.description || undefined,
    short_desc: product.short_desc || undefined,
    images: product.images || [],
    category_id: product.category_id,
    tax_category_id: product.tax_category_id || '',
    brand_id: product.brand_id || '',
    base_price: Number(product.base_price),
    sale_price: product.sale_price ? Number(product.sale_price) : undefined,
    wholesale_price: product.wholesale_price ? Number(product.wholesale_price) : undefined,
    cost_price: product.cost_price ? Number(product.cost_price) : undefined,
    weight: product.weight ? Number(product.weight) : undefined,
    is_physical: product.is_physical,
    length: product.length ? Number(product.length) : undefined,
    width: product.width ? Number(product.width) : undefined,
    height: product.height ? Number(product.height) : undefined,
    parcel_type: parcelType,
    is_liquid: product.is_liquid,
    is_big_size: product.is_big_size,
    is_flammable: product.is_flammable,
    no_free_shipping: product.no_free_shipping,
    status: product.status,
    is_featured: product.is_featured,
    tags: product.tags?.map((tag) => tag.name) || [],
    tag_items: product.tags?.map((tag) => ({ value: tag.name })) || [],
    variants: product.variants?.map((variant) => ({
      id: variant.id,
      name: variant.name,
      sku: variant.sku || '',
      barcode: variant.barcode || '',
      price: Number(variant.price),
      wholesale_price: variant.wholesale_price ? Number(variant.wholesale_price) : undefined,
      cost_price: Number(variant.cost_price || 0),
      weight: variant.weight ? Number(variant.weight) : undefined,
      length: variant.length ? Number(variant.length) : undefined,
      width: variant.width ? Number(variant.width) : undefined,
      height: variant.height ? Number(variant.height) : undefined,
      options: variant.attributes
        ? Object.entries(variant.attributes).map(([name, value]) => ({ name, value }))
        : [],
      image_url: variant.image_url || '',
      is_active: variant.is_active,
      quantity: variant.quantity ?? 0,
      min_quantity: variant.min_quantity ?? 0,
      is_tracking: variant.is_tracking ?? false,
    })),
    quantity: product.inventory?.quantity ?? 0,
    min_quantity: product.inventory?.min_quantity ?? 0,
    is_tracking: product.inventory?.is_tracking ?? false,
  };
}

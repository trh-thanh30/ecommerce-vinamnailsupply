import type { Product, ProductVariant, WishItem } from '@repo/shared';

const EMPTY_DATE = '';

function toWishlistVariant(item: WishItem): ProductVariant[] {
  if (!item.variant_id) return [];

  const displayPrice = Number(item.display_price ?? item.price);
  const variant: ProductVariant = {
    id: item.variant_id,
    product_id: item.product_id,
    name: item.variant_name ?? 'Selected variant',
    sku: item.variant?.sku ?? '',
    barcode: null,
    price: displayPrice,
    wholesale_price: null,
    cost_price: null,
    weight: null,
    length: null,
    width: null,
    height: null,
    display_price: displayPrice,
    display_compare_price: item.display_compare_price ?? null,
    price_tier: item.price_tier,
    attributes: {},
    image_url: item.variant?.image_url ?? null,
    is_active: item.variant?.is_active ?? true,
    quantity: item.variant?.quantity ?? item.product?.quantity ?? 0,
    min_quantity: 0,
    is_tracking: true,
    created_at: EMPTY_DATE,
    updated_at: EMPTY_DATE,
  };

  return [variant];
}

export function toWishlistProductCard(item: WishItem): Product {
  const displayPrice = Number(item.display_price ?? item.price);
  const comparePrice = item.display_compare_price ?? null;

  return {
    id: item.product_id,
    name: item.product_name || item.variant_name || 'Unnamed product',
    category_name: item.product?.category_name || 'Wishlist item',
    brand_name: item.product?.brand_name ?? '',
    slug: item.product?.slug || item.product_id,
    sku: null,
    barcode: null,
    description: null,
    short_desc: null,
    base_price: Number(comparePrice ?? displayPrice),
    sale_price: comparePrice ? displayPrice : null,
    wholesale_price: null,
    cost_price: null,
    display_price: displayPrice,
    display_compare_price: comparePrice,
    price_tier: item.price_tier,
    images: item.variant?.image_url ? [item.variant.image_url] : (item.product?.images ?? []),
    weight: null,
    is_physical: true,
    length: null,
    width: null,
    height: null,
    parcel_type: null,
    is_liquid: false,
    is_big_size: false,
    is_flammable: false,
    no_free_shipping: false,
    quantity: item.product?.quantity ?? 0,
    tags: [],
    status: 'ACTIVE',
    is_featured: item.product?.is_featured ?? false,
    is_wishlist: true,
    view_count: item.product?.view_count ?? 0,
    sold_count: item.product?.sold_count ?? 0,
    category_id: item.product?.category_id ?? '',
    tax_category_id: item.product?.tax_category_id ?? null,
    tax_category: item.product?.tax_category ?? null,
    brand_id: item.product?.brand_id ?? null,
    variants: toWishlistVariant(item),
    avg_rating: 0,
    review_count: 0,
    rating_1_count: 0,
    rating_2_count: 0,
    rating_3_count: 0,
    rating_4_count: 0,
    rating_5_count: 0,
    created_at: EMPTY_DATE,
    updated_at: EMPTY_DATE,
  };
}

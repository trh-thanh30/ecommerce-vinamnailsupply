import { customer_tier, product_status } from '@prisma/client';
import {
  resolveEffectivePrice,
  resolvePrice,
} from 'app/common/utils/price.util';
import { BadRequestError, NotFoundError } from 'app/common/response';

type WishlistProduct = {
  id: string;
  name: string;
  is_deleted: boolean;
  status: product_status;
  base_price: any;
  sale_price: any;
  wholesale_price: any;
  variants: Array<{
    id: string;
    name: string;
    price: any;
    wholesale_price: any;
  }>;
};

type WishlistPricingProduct = Pick<
  WishlistProduct,
  'base_price' | 'sale_price' | 'wholesale_price'
>;

type WishlistPricingVariant = Pick<
  WishlistProduct['variants'][number],
  'price' | 'wholesale_price'
>;

export function assertWishlistProductAvailable(
  product: WishlistProduct | null,
): asserts product is WishlistProduct {
  if (
    !product ||
    product.is_deleted ||
    product.status !== product_status.ACTIVE
  ) {
    throw new NotFoundError('Product not found');
  }
}

export function resolveWishlistVariant(
  product: WishlistProduct,
  variantId?: string,
) {
  const hasVariants = product.variants.length > 0;
  if (hasVariants && !variantId) {
    throw new BadRequestError(
      'Product has variants, please select a specific variant',
    );
  }

  if (!variantId) return null;

  const variant = product.variants.find((item) => item.id === variantId);
  if (!variant) {
    throw new BadRequestError(
      'Variant not found or does not belong to this product',
    );
  }

  return variant;
}

export function resolveWishlistItemPrice(
  product: WishlistPricingProduct,
  customerTier: customer_tier,
  variant?: WishlistPricingVariant | null,
) {
  return resolveEffectivePrice({
    variantPrice: variant?.price,
    variantWholesalePrice: variant?.wholesale_price,
    salePrice: product.sale_price,
    basePrice: product.base_price,
    wholesalePrice: product.wholesale_price,
    customerTier,
  });
}

export function attachResolvedWishlistPrices<
  T extends {
    items: Array<{
      product: WishlistPricingProduct;
      variant: WishlistPricingVariant | null;
    }>;
  },
>(wishlist: T, customerTier: customer_tier) {
  return {
    ...wishlist,
    items: wishlist.items.map((item) => {
      const pricing = resolvePrice({
        variantPrice: item.variant?.price,
        variantWholesalePrice: item.variant?.wholesale_price,
        salePrice: item.product.sale_price,
        basePrice: item.product.base_price,
        wholesalePrice: item.product.wholesale_price,
        customerTier,
      });
      const product = { ...item.product };
      Reflect.deleteProperty(product, 'base_price');
      Reflect.deleteProperty(product, 'sale_price');
      Reflect.deleteProperty(product, 'wholesale_price');

      const variant = item.variant ? { ...item.variant } : null;
      if (variant) {
        Reflect.deleteProperty(variant, 'price');
        Reflect.deleteProperty(variant, 'wholesale_price');
      }

      return {
        ...item,
        price: pricing.display_price,
        display_price: pricing.display_price,
        display_compare_price: pricing.display_compare_price,
        price_tier: pricing.price_tier,
        product,
        variant,
      };
    }),
  };
}

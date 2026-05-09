import { customer_tier, product_status } from '@prisma/client';
import { resolveEffectivePrice } from 'app/common/helpers/price.util';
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
  product: WishlistProduct,
  customerTier: customer_tier,
  variant?: ReturnType<typeof resolveWishlistVariant>,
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

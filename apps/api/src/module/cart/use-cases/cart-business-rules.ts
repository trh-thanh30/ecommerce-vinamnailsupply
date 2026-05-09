import { Prisma, customer_tier } from '@prisma/client';
import {
  resolveEffectivePrice,
  resolvePrice,
} from 'app/common/helpers/price.util';
import { BadRequestError } from 'app/common/response';
import { CartWithItems } from '../repository/cart.repository';

type StockItem = {
  quantity: number;
  inventory?: { quantity: number; reserved: number } | null;
};

export function assertAvailableQuantity(
  item: StockItem,
  requestedQuantity: number,
) {
  const availableQuantity = getAvailableQuantity(item);

  if (availableQuantity <= 0) {
    throw new BadRequestError('This product is out of stock');
  }

  if (requestedQuantity > availableQuantity) {
    throw new BadRequestError(
      `Only ${Math.max(0, availableQuantity)} item(s) available in stock`,
    );
  }
}

export function getAvailableQuantity(item: StockItem) {
  return item.inventory
    ? Math.max(0, item.inventory.quantity - item.inventory.reserved)
    : Math.max(0, item.quantity);
}

export function calculateCartSubtotal(
  items: CartWithItems['items'],
  customerTier: customer_tier,
) {
  return items.reduce((sum, item) => {
    const price = resolveEffectivePrice({
      variantPrice: item.variant?.price,
      variantWholesalePrice: item.variant?.wholesale_price,
      salePrice: item.product.sale_price,
      basePrice: item.product.base_price,
      wholesalePrice: item.product.wholesale_price,
      customerTier,
    });
    return sum + Number(price) * item.quantity;
  }, 0);
}

export function attachResolvedPrices<T extends CartWithItems>(
  cart: T,
  customerTier: customer_tier,
) {
  return {
    ...cart,
    items: cart.items.map((item) => {
      const productPricing = resolvePrice({
        basePrice: item.product.base_price,
        salePrice: item.product.sale_price,
        wholesalePrice: item.product.wholesale_price,
        customerTier,
      });
      const variantPricing = item.variant
        ? resolvePrice({
            basePrice: item.product.base_price,
            salePrice: item.product.sale_price,
            wholesalePrice: item.product.wholesale_price,
            variantPrice: item.variant.price,
            variantWholesalePrice: item.variant.wholesale_price,
            customerTier,
          })
        : null;

      return {
        ...item,
        available_quantity: getAvailableQuantity(item.variant ?? item.product),
        product: {
          ...item.product,
          display_price: productPricing.display_price,
          display_compare_price: productPricing.display_compare_price,
          price_tier: productPricing.price_tier,
        },
        variant: item.variant
          ? {
              ...item.variant,
              display_price: variantPricing!.display_price,
              display_compare_price: variantPricing!.display_compare_price,
              price_tier: variantPricing!.price_tier,
            }
          : item.variant,
      };
    }),
  };
}

export type ResolvedCart = ReturnType<
  typeof attachResolvedPrices<CartWithItems>
>;

export type CartTransaction = Prisma.TransactionClient;

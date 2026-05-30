import { customer_tier } from '@prisma/client';
import {
  assertAvailableQuantity,
  attachResolvedPrices,
  calculateCartSubtotal,
  getAvailableQuantity,
} from '../use-cases/cart-business-rules';

describe('cart business rules', () => {
  it('calculates available quantity from inventory reservation first', () => {
    expect(
      getAvailableQuantity({
        quantity: 99,
        inventory: { quantity: 10, reserved: 4 },
      }),
    ).toBe(6);
    expect(getAvailableQuantity({ quantity: 3 })).toBe(3);
    expect(
      getAvailableQuantity({
        quantity: 99,
        inventory: { quantity: 2, reserved: 5 },
      }),
    ).toBe(0);
  });

  it('rejects out of stock and over-requested quantities', () => {
    expect(() => assertAvailableQuantity({ quantity: 0 }, 1)).toThrow(
      'This product is out of stock',
    );
    expect(() => assertAvailableQuantity({ quantity: 3 }, 4)).toThrow(
      'Only 3 item(s) available in stock',
    );
    expect(() => assertAvailableQuantity({ quantity: 3 }, 3)).not.toThrow();
  });

  it('calculates subtotal using variant and wholesale pricing', () => {
    const items = [
      {
        quantity: 2,
        product: {
          base_price: 100,
          sale_price: 80,
          wholesale_price: 70,
        },
        variant: null,
      },
      {
        quantity: 3,
        product: {
          base_price: 100,
          sale_price: null,
          wholesale_price: 70,
        },
        variant: {
          price: 90,
          wholesale_price: 60,
        },
      },
    ] as any;

    expect(calculateCartSubtotal(items, customer_tier.MEMBER)).toBe(430);
    expect(calculateCartSubtotal(items, customer_tier.WHOLESALE)).toBe(320);
  });

  it('attaches resolved display prices and available quantity to cart items', () => {
    const cart = {
      id: 'cart-1',
      items: [
        {
          id: 'item-1',
          quantity: 1,
          product: {
            quantity: 10,
            inventory: { quantity: 5, reserved: 2 },
            base_price: 100,
            sale_price: 80,
            wholesale_price: 70,
          },
          variant: {
            quantity: 8,
            inventory: { quantity: 4, reserved: 1 },
            price: 90,
            wholesale_price: 65,
          },
        },
      ],
    } as any;

    const resolved = attachResolvedPrices(cart, customer_tier.WHOLESALE);

    expect(resolved.items[0]).toMatchObject({
      available_quantity: 3,
      product: {
        display_price: 70,
        display_compare_price: 80,
        price_tier: 'WHOLESALE',
      },
      variant: {
        display_price: 65,
        display_compare_price: 90,
        price_tier: 'WHOLESALE',
      },
    });
  });
});

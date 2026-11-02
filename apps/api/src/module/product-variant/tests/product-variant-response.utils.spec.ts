import { user_role } from '@prisma/client';
import { serializeProductVariantForAccess } from '../utils/product-variant-response.utils';

describe('product variant response serializer', () => {
  const variant = {
    id: 'variant-1',
    price: 90,
    wholesale_price: 65,
    cost_price: 45,
    product: {
      id: 'product-1',
      base_price: 100,
      wholesale_price: 70,
      cost_price: 50,
    },
  };

  it('removes private pricing from public variant and nested product data', () => {
    const result = serializeProductVariantForAccess(variant);

    expect(result).not.toHaveProperty('wholesale_price');
    expect(result).not.toHaveProperty('cost_price');
    expect(result.product).not.toHaveProperty('wholesale_price');
    expect(result.product).not.toHaveProperty('cost_price');
  });

  it('preserves private pricing for admin users', () => {
    const result = serializeProductVariantForAccess(variant, {
      role: user_role.ADMIN,
    });

    expect(result.wholesale_price).toBe(65);
    expect(result.cost_price).toBe(45);
    expect(result.product.wholesale_price).toBe(70);
    expect(result.product.cost_price).toBe(50);
  });
});

import { payment_method, customer_tier, Prisma } from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import { CheckoutStateUseCase } from '../../payment/use-cases/checkout-state.use-case';

function makeSelectedItem(overrides: Record<string, unknown> = {}) {
  return {
    id: 'cart-item-1',
    product_id: 'product-1',
    variant_id: null,
    quantity: 5,
    product: {
      id: 'product-1',
      name: 'Product 1',
      category_id: 'category-1',
      base_price: new Prisma.Decimal(20),
      sale_price: null,
      wholesale_price: null,
      is_physical: true,
      weight: null,
      length: null,
      width: null,
      height: null,
      parcel_type: null,
      is_liquid: false,
      is_flammable: false,
      no_free_shipping: false,
    },
    variant: null,
    applied_discount: {
      coupon_id: 'bulk-coupon-1',
      code: 'SUMMER2026',
      name: 'Summer Bulk',
      allow_coupon_stacking: false,
      allow_loyalty_stacking: false,
    },
    ...overrides,
  };
}

function makeUseCase(selectedItems = [makeSelectedItem()]) {
  const paymentRepository = {
    findCustomerById: jest.fn().mockResolvedValue({
      id: 'customer-1',
      user_id: 'user-1',
      customer_tier: customer_tier.MEMBER,
    }),
  };
  const cartService = {
    getSelectedItemsWithTotals: jest.fn().mockResolvedValue({
      selectedItems,
      subtotal: 100,
      discountAmount: 10,
    }),
  };
  const couponService = {
    validateAndCalc: jest.fn(),
  };
  const shippingService = {
    isCodAvailable: jest.fn().mockResolvedValue(false),
    getShippingQuote: jest.fn().mockResolvedValue({
      options: [{ service: { id: 'ship-1' }, total_price: 5 }],
    }),
  };
  const addressService = {
    listCustomerAddresses: jest.fn(),
  };
  const loyaltyService = {
    getCustomerLoyalty: jest.fn(),
    previewRedemption: jest.fn(),
  };

  return {
    useCase: new CheckoutStateUseCase(
      paymentRepository as never,
      cartService as never,
      couponService as never,
      shippingService as never,
      addressService as never,
      loyaltyService as never,
    ),
    couponService,
    loyaltyService,
  };
}

const baseDto = {
  selected_item_ids: ['cart-item-1'],
  payment_method: payment_method.CASH_ON_DELIVERY,
  email: 'customer@example.com',
  first_name: 'Jane',
  last_name: 'Doe',
  phone: '07000000000',
  address_line1: '1 Test Street',
  city: 'London',
  postal_code: 'SW1A 1AA',
  country: 'GB',
};

describe('CheckoutStateUseCase bulk stacking rules', () => {
  it('blocks coupon codes when selected bulk discount is non-stackable', async () => {
    const { useCase, couponService } = makeUseCase();

    await expect(
      useCase.execute(
        {
          ...baseDto,
          coupon_code: 'SAVE10',
        },
        'customer-1',
      ),
    ).rejects.toThrow(BadRequestError);
    expect(couponService.validateAndCalc).not.toHaveBeenCalled();
  });

  it('blocks entering the same bulk coupon code manually', async () => {
    const { useCase, couponService } = makeUseCase();

    await expect(
      useCase.execute(
        {
          ...baseDto,
          coupon_code: 'SUMMER2026',
        },
        'customer-1',
      ),
    ).rejects.toThrow('already applied as a quantity discount');
    expect(couponService.validateAndCalc).not.toHaveBeenCalled();
  });

  it('allows coupon code when selected bulk discount allows coupon stacking', async () => {
    const { useCase, couponService } = makeUseCase([
      makeSelectedItem({
        applied_discount: {
          coupon_id: 'bulk-coupon-1',
          code: 'SUMMER2026',
          name: 'Summer Bulk',
          allow_coupon_stacking: true,
          allow_loyalty_stacking: true,
        },
      }),
    ]);
    couponService.validateAndCalc.mockResolvedValue({
      coupon: { id: 'coupon-2', code: 'SAVE10' },
      discountAmount: 5,
      finalShippingFee: 5,
    });

    await expect(
      useCase.execute(
        {
          ...baseDto,
          coupon_code: 'SAVE10',
        },
        'customer-1',
      ),
    ).resolves.toMatchObject({
      discountAmount: 15,
    });
    expect(couponService.validateAndCalc).toHaveBeenCalled();
  });

  it('blocks loyalty when selected bulk discount is non-stackable with loyalty', async () => {
    const { useCase, loyaltyService } = makeUseCase();

    await expect(
      useCase.execute(
        {
          ...baseDto,
          loyalty_points: 100,
        },
        'customer-1',
      ),
    ).rejects.toThrow('Loyalty points cannot be combined');
    expect(loyaltyService.getCustomerLoyalty).not.toHaveBeenCalled();
  });
});

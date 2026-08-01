import { customer_tier, tax_mode } from '@prisma/client';
import { CheckoutStateUseCase } from '../use-cases/checkout-state.use-case';

function buildUseCase(overrides?: {
  taxRate?: number;
  itemTaxRates?: number[];
  withoutTaxCategory?: boolean;
  subtotal?: number;
  shippingFee?: number;
  couponDiscountAmount?: number;
  couponType?: 'FIXED_AMOUNT' | 'PERCENTAGE' | 'FREE_SHIP';
}) {
  const resolveTaxCategory = (index: number) => {
    if (overrides?.withoutTaxCategory) {
      return null;
    }

    const rate = overrides?.itemTaxRates?.[index] ?? overrides?.taxRate ?? 20;

    return {
      id: `tax-${rate}-${index}`,
      code: `VAT_${rate}_${index}`,
      name: `${rate}% VAT`,
      rate,
    };
  };
  const selectedItems = [
    {
      id: 'cart-item-1',
      product_id: 'product-1',
      variant_id: null,
      quantity: 1,
      product: {
        id: 'product-1',
        name: 'Product 1',
        category_id: 'category-id',
        base_price: 22,
        sale_price: null,
        wholesale_price: null,
        tax_category: resolveTaxCategory(0),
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
    },
    {
      id: 'cart-item-2',
      product_id: 'product-2',
      variant_id: null,
      quantity: 1,
      product: {
        id: 'product-2',
        name: 'Product 2',
        category_id: 'category-id',
        base_price: 310,
        sale_price: null,
        wholesale_price: null,
        tax_category: resolveTaxCategory(1),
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
    },
    {
      id: 'cart-item-3',
      product_id: 'product-3',
      variant_id: null,
      quantity: 1,
      product: {
        id: 'product-3',
        name: 'Product 3',
        category_id: 'category-id',
        base_price: 60,
        sale_price: null,
        wholesale_price: null,
        tax_category: resolveTaxCategory(2),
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
    },
  ];

  const paymentRepository = {
    findCustomerById: jest.fn().mockResolvedValue({
      id: 'customer-id',
      user_id: 'user-id',
      customer_tier: customer_tier.MEMBER,
    }),
  };
  const cartService = {
    getSelectedItemsWithTotals: jest.fn().mockResolvedValue({
      selectedItems,
      subtotal: overrides?.subtotal ?? 392,
    }),
  };
  const couponService = { validateAndCalc: jest.fn() };
  if (overrides?.couponDiscountAmount !== undefined) {
    couponService.validateAndCalc.mockResolvedValue({
      coupon: {
        id: 'coupon-id',
        code: 'SAVE',
        type: overrides.couponType ?? 'FIXED_AMOUNT',
      },
      discountAmount: overrides.couponDiscountAmount,
      finalShippingFee: overrides.shippingFee ?? 0,
    });
  }
  const shippingService = {
    isCodAvailable: jest.fn().mockResolvedValue(false),
    getShippingQuote: jest.fn().mockResolvedValue({
      options: [
        {
          total_price: overrides?.shippingFee ?? 0,
          service: { id: 'shipping-service-id' },
        },
      ],
    }),
  };
  const addressService = { listCustomerAddresses: jest.fn() };
  const loyaltyService = {
    getCustomerLoyalty: jest.fn(),
    previewRedemption: jest.fn(),
  };
  const useCase = new CheckoutStateUseCase(
    paymentRepository as any,
    cartService as any,
    couponService as any,
    shippingService as any,
    addressService as any,
    loyaltyService as any,
  );

  return { useCase };
}

const checkoutDto = {
  selected_item_ids: ['cart-item-1', 'cart-item-2', 'cart-item-3'],
  email: 'customer@example.com',
  first_name: 'Customer',
  last_name: 'Name',
  phone: '0123456789',
  address_line1: 'Address line 1',
  city: 'London',
  postal_code: 'AB12CD',
  country: 'GB',
};

describe('CheckoutStateUseCase VAT included', () => {
  it('extracts VAT from the final payable total and does not add VAT to the payment total', async () => {
    const { useCase } = buildUseCase();

    const result = await useCase.execute(checkoutDto, 'customer-id');

    expect(result.vatAmount).toBe(65.33);
    expect(result.totalAmount).toBe(392);
    expect(result.codAvailable).toBe(false);
    expect(result.vatSnapshot).toEqual({
      vat_enabled: true,
      vat_rate: 20,
      vat_label: 'VAT',
      vat_amount: 65.33,
      tax_mode: tax_mode.INCLUDED,
    });
  });

  it('extracts order-level VAT from the grand total including shipping', async () => {
    const { useCase } = buildUseCase({ shippingFee: 10 });

    const result = await useCase.execute(checkoutDto, 'customer-id');

    expect(result.totalAmount).toBe(402);
    expect(result.vatAmount).toBe(67);
    expect(result.vatSnapshot).toMatchObject({
      vat_enabled: true,
      vat_rate: 20,
      vat_amount: 67,
      tax_mode: tax_mode.INCLUDED,
    });
  });

  it('uses grand total divided by six for the common 20% VAT invoice case', async () => {
    const { useCase } = buildUseCase({ subtotal: 18, shippingFee: 5 });

    const result = await useCase.execute(checkoutDto, 'customer-id');

    expect(result.totalAmount).toBe(23);
    expect(result.vatAmount).toBe(3.83);
    expect(result.vatSnapshot).toMatchObject({
      vat_enabled: true,
      vat_rate: 20,
      vat_amount: 3.83,
      tax_mode: tax_mode.INCLUDED,
    });
  });

  it('does not show VAT for zero-rated products', async () => {
    const { useCase } = buildUseCase({ taxRate: 0 });

    const result = await useCase.execute(checkoutDto, 'customer-id');

    expect(result.vatAmount).toBe(0);
    expect(result.totalAmount).toBe(392);
    expect(result.vatSnapshot).toMatchObject({
      vat_enabled: false,
      vat_rate: 0,
      vat_amount: 0,
      tax_mode: tax_mode.INCLUDED,
    });
  });

  it('does not show VAT for products without a tax category during rollout', async () => {
    const { useCase } = buildUseCase({ withoutTaxCategory: true });

    const result = await useCase.execute(checkoutDto, 'customer-id');

    expect(result.vatAmount).toBe(0);
    expect(result.totalAmount).toBe(392);
    expect(result.vatSnapshot).toMatchObject({
      vat_enabled: false,
      vat_rate: 0,
      vat_amount: 0,
      tax_mode: tax_mode.INCLUDED,
    });
    expect(result.itemTaxSnapshots).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          tax_category_id: null,
          tax_category_code: null,
          tax_category_name: null,
          tax_rate: 0,
          tax_amount: 0,
        }),
      ]),
    );
  });

  it('sets the order-level rate to 0 for mixed positive VAT rates while preserving item snapshots', async () => {
    const { useCase } = buildUseCase({ itemTaxRates: [20, 5, 0] });

    const result = await useCase.execute(checkoutDto, 'customer-id');

    expect(result.vatAmount).toBe(18.43);
    expect(result.vatSnapshot).toMatchObject({
      vat_enabled: true,
      vat_rate: 0,
      vat_amount: 18.43,
      tax_mode: tax_mode.INCLUDED,
    });
    expect(result.itemTaxSnapshots).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          cart_item_id: 'cart-item-1',
          tax_rate: 20,
          tax_amount: 3.67,
        }),
        expect.objectContaining({
          cart_item_id: 'cart-item-2',
          tax_rate: 5,
          tax_amount: 14.76,
        }),
        expect.objectContaining({
          cart_item_id: 'cart-item-3',
          tax_rate: 0,
          tax_amount: 0,
        }),
      ]),
    );
  });

  it('allocates product discounts before extracting included VAT', async () => {
    const { useCase } = buildUseCase({ couponDiscountAmount: 92 });

    const result = await useCase.execute(
      { ...checkoutDto, coupon_code: 'SAVE' },
      'customer-id',
    );

    expect(result.discountAmount).toBe(92);
    expect(result.totalAmount).toBe(300);
    expect(result.vatAmount).toBe(50);
    expect(result.itemTaxSnapshots).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          cart_item_id: 'cart-item-1',
          tax_amount: 2.81,
        }),
        expect.objectContaining({
          cart_item_id: 'cart-item-2',
          tax_amount: 39.54,
        }),
        expect.objectContaining({
          cart_item_id: 'cart-item-3',
          tax_amount: 7.65,
        }),
      ]),
    );
  });

  it('does not reduce product VAT for free shipping coupons', async () => {
    const { useCase } = buildUseCase({
      shippingFee: 10,
      couponDiscountAmount: 10,
      couponType: 'FREE_SHIP',
    });

    const result = await useCase.execute(
      { ...checkoutDto, coupon_code: 'SHIPFREE' },
      'customer-id',
    );

    expect(result.discountAmount).toBe(10);
    expect(result.totalAmount).toBe(392);
    expect(result.vatAmount).toBe(65.33);
  });
});

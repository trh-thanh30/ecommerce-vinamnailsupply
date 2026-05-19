import { customer_tier, tax_mode } from '@prisma/client';
import { CheckoutStateUseCase } from './checkout-state.use-case';

function buildUseCase(overrides?: {
  vatSetting?: { vat_enabled: boolean; vat_rate: number; vat_label: string };
  subtotal?: number;
  shippingFee?: number;
}) {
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
  const shippingService = {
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
  const vatSettingService = {
    getSetting: jest.fn().mockResolvedValue(
      overrides?.vatSetting ?? {
        vat_enabled: true,
        vat_rate: 20,
        vat_label: 'VAT',
      },
    ),
  };

  const useCase = new CheckoutStateUseCase(
    paymentRepository as any,
    cartService as any,
    couponService as any,
    shippingService as any,
    addressService as any,
    loyaltyService as any,
    vatSettingService as any,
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
  it('extracts VAT from each product line and does not add VAT to the payment total', async () => {
    const { useCase } = buildUseCase();

    const result = await useCase.execute(checkoutDto, 'customer-id');

    expect(result.vatAmount).toBe(65.33);
    expect(result.totalAmount).toBe(392);
    expect(result.vatSnapshot).toEqual({
      vat_enabled: true,
      vat_rate: 20,
      vat_label: 'VAT',
      vat_amount: 65.33,
      tax_mode: tax_mode.INCLUDED,
    });
  });

  it('does not show VAT when VAT is disabled', async () => {
    const { useCase } = buildUseCase({
      vatSetting: { vat_enabled: false, vat_rate: 20, vat_label: 'VAT' },
    });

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
});

import { Injectable } from '@nestjs/common';
import {
  Address,
  Coupon,
  customer_tier,
  Prisma,
  tax_mode,
} from '@prisma/client';
import { resolveEffectivePrice } from 'app/common/helpers/price.util';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { AddressService } from 'app/module/address/address.service';
import { CartService } from 'app/module/cart/cart.service';
import { CouponService } from 'app/module/coupon/coupon.service';
import { LoyaltyService } from 'app/module/loyalty/loyalty.service';
import { ShippingService } from 'app/module/shipping-fee/shipping-fee.service';
import { VatSettingService } from 'app/module/vat-setting/vat-setting.service';
import { isVatVisible, normalizeVatRate } from '@repo/shared';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { PaymentRepository } from '../repository/payment.repository';

@Injectable()
export class CheckoutStateUseCase {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly cartService: CartService,
    private readonly couponService: CouponService,
    private readonly shippingService: ShippingService,
    private readonly addressService: AddressService,
    private readonly loyaltyService: LoyaltyService,
    private readonly vatSettingService: VatSettingService,
  ) {}

  async execute(
    dto: CreatePaymentDto,
    customerId: string,
    requireGuestCheckoutDetails = true,
  ) {
    const customer = await this.paymentRepository.findCustomerById(customerId);

    this.validateGuestCheckoutInput(
      dto,
      !customer?.user_id,
      requireGuestCheckoutDetails,
    );

    const customerTier = customer?.customer_tier ?? customer_tier.MEMBER;

    if (!dto.selected_item_ids || dto.selected_item_ids.length === 0) {
      throw new BadRequestError('Must select at least 1 product');
    }

    const { selectedItems, subtotal } =
      await this.cartService.getSelectedItemsWithTotals(
        customerId,
        dto.selected_item_ids,
      );

    const address = await this.resolveCheckoutAddress(dto, customerId);

    const shippingQuote = await this.shippingService.getShippingQuote(
      address.postal_code,
      selectedItems.map((item) => ({
        quantity: item.quantity,
        product: {
          id: item.product.id,
          name: item.product.name,
          is_physical: item.product.is_physical,
          weight: item.product.weight ? Number(item.product.weight) : null,
          length: item.product.length ? Number(item.product.length) : null,
          width: item.product.width ? Number(item.product.width) : null,
          height: item.product.height ? Number(item.product.height) : null,
          parcel_type: item.product.parcel_type,
          is_liquid: item.product.is_liquid,
          is_flammable: item.product.is_flammable,
          no_free_shipping: item.product.no_free_shipping ?? false,
        },
        variant: item.variant
          ? {
              id: item.variant.id,
              weight: item.variant.weight ? Number(item.variant.weight) : null,
              length: item.variant.length ? Number(item.variant.length) : null,
              width: item.variant.width ? Number(item.variant.width) : null,
              height: item.variant.height ? Number(item.variant.height) : null,
            }
          : null,
      })),
      subtotal,
    );
    const selectedShippingOption = dto.shipping_service_id
      ? shippingQuote.options.find(
          (option) => option.service.id === dto.shipping_service_id,
        )
      : shippingQuote.options[0];

    if (dto.shipping_service_id && !selectedShippingOption) {
      throw new BadRequestError(
        'Selected shipping option is not available for this address',
      );
    }

    const shippingFee = selectedShippingOption?.total_price ?? 0;

    let discountAmount = 0;
    let finalShippingFee = shippingFee;
    let coupon: Coupon | null = null;
    let loyaltyRedemption: {
      requested_points: number;
      usable_points: number;
      effective_points: number;
      discount_amount: number;
      max_discount_amount: number;
      redemption_mode: string;
    } | null = null;

    if (dto.coupon_code) {
      const result = await this.couponService.validateAndCalc(
        dto.coupon_code,
        customerId,
        subtotal,
        shippingFee,
        selectedItems.map((item) => ({
          product_id: item.product_id,
          category_id: item.product.category_id,
          total_price:
            item.quantity *
            resolveEffectivePrice({
              variantPrice: item.variant?.price,
              variantWholesalePrice: item.variant?.wholesale_price,
              salePrice: item.product.sale_price,
              basePrice: item.product.base_price,
              wholesalePrice: item.product.wholesale_price,
              customerTier,
            }),
        })),
      );
      coupon = result.coupon;
      discountAmount = result.discountAmount;
      finalShippingFee = result.finalShippingFee;
    }

    if (dto.loyalty_points) {
      const { setting } =
        await this.loyaltyService.getCustomerLoyalty(customerId);

      if (coupon && !setting.allow_coupon_stacking) {
        throw new BadRequestError(
          'Loyalty points cannot be used together with a coupon for this order',
        );
      }

      loyaltyRedemption = await this.loyaltyService.previewRedemption(
        customerId,
        {
          points: dto.loyalty_points,
          subtotal: subtotal - discountAmount,
          shipping_fee: finalShippingFee,
        },
      );
      discountAmount += loyaltyRedemption.discount_amount;
    }

    const grossTotalAmount = Math.max(
      0,
      subtotal - discountAmount + finalShippingFee,
    );
    const vatSetting = await this.vatSettingService.getSetting();
    const vatRate = Number(vatSetting.vat_rate);
    const vatEnabled = isVatVisible({ ...vatSetting, vat_rate: vatRate });
    const vatAmount = vatEnabled
      ? this.calculateIncludedVatFromItems(selectedItems, customerTier, vatRate)
      : 0;

    return {
      subtotal,
      discountAmount,
      finalShippingFee,
      vatAmount,
      totalAmount: grossTotalAmount,
      vatSnapshot: {
        vat_enabled: vatEnabled,
        vat_rate: vatEnabled ? vatRate : 0,
        vat_label: vatSetting.vat_label,
        vat_amount: vatAmount,
        tax_mode: tax_mode.INCLUDED,
      },
      selectedItems,
      address,
      coupon,
      loyaltyRedemption,
      shippingQuote,
      selectedShippingOption,
    };
  }

  private calculateIncludedVatFromItems(
    selectedItems: Awaited<
      ReturnType<CartService['getSelectedItemsWithTotals']>
    >['selectedItems'],
    customerTier: customer_tier,
    vatRate: number,
  ) {
    const amount = selectedItems.reduce((total, item) => {
      const unitPrice = resolveEffectivePrice({
        variantPrice: item.variant?.price,
        variantWholesalePrice: item.variant?.wholesale_price,
        salePrice: item.product.sale_price,
        basePrice: item.product.base_price,
        wholesalePrice: item.product.wholesale_price,
        customerTier,
      });

      return (
        total + this.calculateIncludedVatRaw(unitPrice * item.quantity, vatRate)
      );
    }, 0);

    return Math.round((amount + Number.EPSILON) * 100) / 100;
  }

  private calculateIncludedVatRaw(grossAmount: number, vatRate: number) {
    const gross = Number(grossAmount);
    const rate = normalizeVatRate(vatRate);

    if (!Number.isFinite(gross) || gross <= 0 || rate <= 0) {
      return 0;
    }

    return (gross * rate) / (100 + rate);
  }

  async syncGuestCustomerProfile(
    customerId: string,
    dto: Pick<CreatePaymentDto, 'email' | 'phone' | 'first_name' | 'last_name'>,
  ) {
    const customer = await this.paymentRepository.findCustomerById(customerId);

    if (!customer || customer.user_id) {
      return;
    }

    const nextEmail = dto.email?.trim();
    const nextPhone = dto.phone?.trim();
    const nextUsername = [dto.first_name?.trim(), dto.last_name?.trim()]
      .filter(Boolean)
      .join(' ')
      .trim();

    const hasChanges =
      (nextEmail && nextEmail !== customer.email) ||
      (nextPhone && nextPhone !== customer.phone) ||
      (nextUsername && nextUsername !== customer.username);

    if (!hasChanges) {
      return;
    }

    await this.paymentRepository.updateCustomer(customer.id, {
      ...(nextEmail ? { email: nextEmail } : {}),
      ...(nextPhone ? { phone: nextPhone } : {}),
      ...(nextUsername ? { username: nextUsername } : {}),
    });
  }

  private async resolveCheckoutAddress(
    dto: CreatePaymentDto,
    customerId: string,
  ): Promise<Address> {
    if (dto.address_id) {
      const savedAddress = await this.resolveAddress(
        customerId,
        dto.address_id,
      );

      return {
        ...savedAddress,
        email: dto.email?.trim() || savedAddress.email,
        company: dto.company?.trim() || savedAddress.company,
        receiver_name: dto.receiver_name?.trim() || savedAddress.receiver_name,
        first_name: dto.first_name?.trim() || savedAddress.first_name,
        last_name: dto.last_name?.trim() || savedAddress.last_name,
        phone: dto.phone?.trim() || savedAddress.phone,
        address_line1: dto.address_line1?.trim() || savedAddress.address_line1,
        address_line2: dto.address_line2?.trim() || savedAddress.address_line2,
        city: dto.city?.trim() || savedAddress.city,
        state: dto.state?.trim() || savedAddress.state,
        postal_code: dto.postal_code?.trim() || savedAddress.postal_code,
        country: dto.country?.trim() || savedAddress.country,
        note: dto.note?.trim() || savedAddress.note,
      };
    }

    if (this.hasDirectAddressInput(dto)) {
      const firstName = dto.first_name?.trim() || '';
      const lastName = dto.last_name?.trim() || '';
      const receiverName = dto.receiver_name?.trim();

      return {
        id: '',
        customer_id: customerId,
        email: dto.email?.trim() || null,
        company: dto.company?.trim() || null,
        receiver_name:
          receiverName ||
          [firstName, lastName].filter(Boolean).join(' ') ||
          null,
        first_name: firstName,
        last_name: lastName,
        phone: dto.phone?.trim() || '',
        address_line1: dto.address_line1?.trim() || '',
        address_line2: dto.address_line2?.trim() || '',
        city: dto.city?.trim() || '',
        state: dto.state?.trim() || '',
        postal_code: dto.postal_code?.trim() || '',
        country: dto.country?.trim() || 'GB',
        note: dto.note?.trim() || null,
        is_default: false,
        created_at: new Date(),
        updated_at: new Date(),
      };
    }

    try {
      return await this.resolveAddress(customerId, undefined);
    } catch {
      return {
        id: '',
        customer_id: customerId,
        email: null,
        company: null,
        receiver_name: null,
        first_name: '',
        last_name: '',
        phone: '',
        address_line1: '',
        address_line2: '',
        city: '',
        state: '',
        postal_code: '',
        country: 'GB',
        note: null,
        is_default: false,
        created_at: new Date(),
        updated_at: new Date(),
      };
    }
  }

  private validateGuestCheckoutInput(
    dto: CreatePaymentDto,
    isGuestCheckout: boolean,
    requireFullDetails: boolean,
  ) {
    if (!isGuestCheckout || !requireFullDetails) {
      return;
    }

    const requiredContactFields: Array<[string | undefined, string]> = [
      [dto.email, 'Email is required for guest checkout'],
      [dto.first_name, 'First name is required for guest checkout'],
      [dto.last_name, 'Last name is required for guest checkout'],
      [dto.phone, 'Phone is required for guest checkout'],
    ];

    for (const [value, message] of requiredContactFields) {
      if (!value?.trim()) {
        throw new BadRequestError(message);
      }
    }

    if (dto.address_id) {
      return;
    }

    const requiredAddressFields: Array<[string | undefined, string]> = [
      [dto.address_line1, 'Address line 1 is required for guest checkout'],
      [dto.city, 'City is required for guest checkout'],
      [dto.postal_code, 'Postal code is required for guest checkout'],
      [dto.country, 'Country is required for guest checkout'],
    ];

    for (const [value, message] of requiredAddressFields) {
      if (!value?.trim()) {
        throw new BadRequestError(message);
      }
    }
  }

  private hasDirectAddressInput(dto: CreatePaymentDto) {
    return [
      dto.email,
      dto.company,
      dto.first_name,
      dto.last_name,
      dto.receiver_name,
      dto.phone,
      dto.address_line1,
      dto.address_line2,
      dto.city,
      dto.state,
      dto.postal_code,
      dto.country,
    ].some((value) => value?.trim());
  }

  private async resolveAddress(
    customerId: string,
    addressId: string | undefined,
    tx?: Prisma.TransactionClient,
  ) {
    const addresses = await this.addressService.listCustomerAddresses(
      customerId,
      tx,
    );

    if (!addresses.length) {
      throw new BadRequestError(
        'You do not have a shipping address. Please add an address before placing an order.',
      );
    }

    if (addressId) {
      const found = addresses.find((a) => a.id === addressId);
      if (!found) {
        throw new NotFoundError(
          'Address not found or does not belong to your account.',
        );
      }
      return found;
    }

    return addresses.find((a) => a.is_default) ?? addresses[0];
  }
}

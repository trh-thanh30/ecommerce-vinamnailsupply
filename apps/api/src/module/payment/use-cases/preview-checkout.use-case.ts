import { Injectable } from '@nestjs/common';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { CheckoutStateUseCase } from './checkout-state.use-case';

@Injectable()
export class PreviewCheckoutUseCase {
  constructor(private readonly checkoutStateUseCase: CheckoutStateUseCase) {}

  async execute(dto: CreatePaymentDto, customerId: string) {
    await this.checkoutStateUseCase.syncGuestCustomerProfile(customerId, dto);

    const {
      subtotal,
      discountAmount,
      finalShippingFee,
      vatAmount,
      totalAmount,
      coupon,
      bulkDiscountAmount,
      address,
      loyaltyRedemption,
      shippingQuote,
      selectedShippingOption,
      codAvailable,
    } = await this.checkoutStateUseCase.execute(dto, customerId, false);

    return {
      subtotal,
      discountAmount,
      bulkDiscountAmount,
      shippingFee: finalShippingFee,
      vatAmount,
      totalAmount,
      coupon_code: coupon?.code ?? null,
      loyaltyRedemption,
      shippingOptions: shippingQuote.options,
      selectedShippingServiceId:
        selectedShippingOption?.service.id ??
        shippingQuote.options[0]?.service.id ??
        null,
      codAvailable,
      address: {
        country: address.country,
        city: address.city,
      },
    };
  }
}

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
      totalAmount,
      coupon,
      address,
      loyaltyRedemption,
    } = await this.checkoutStateUseCase.execute(dto, customerId, false);

    return {
      subtotal,
      discountAmount,
      shippingFee: finalShippingFee,
      totalAmount,
      coupon_code: coupon?.code ?? null,
      loyaltyRedemption,
      address: {
        country: address.country,
        city: address.city,
      },
    };
  }
}

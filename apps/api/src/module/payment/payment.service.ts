import { Injectable } from '@nestjs/common';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { CreatePaymentIntentUseCase } from './use-cases/create-payment-intent.use-case';
import { PreviewCheckoutUseCase } from './use-cases/preview-checkout.use-case';
import { RefundPaymentUseCase } from './use-cases/refund-payment.use-case';

@Injectable()
export class PaymentService {
  constructor(
    private readonly createPaymentIntentUseCase: CreatePaymentIntentUseCase,
    private readonly previewCheckoutUseCase: PreviewCheckoutUseCase,
    private readonly refundPaymentUseCase: RefundPaymentUseCase,
  ) {}

  createPaymentIntent(dto: CreatePaymentDto, customerId: string) {
    return this.createPaymentIntentUseCase.execute(dto, customerId);
  }

  previewCheckout(dto: CreatePaymentDto, customerId: string) {
    return this.previewCheckoutUseCase.execute(dto, customerId);
  }

  refund(paymentId: string) {
    return this.refundPaymentUseCase.execute(paymentId);
  }
}

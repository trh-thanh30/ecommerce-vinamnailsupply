import { Injectable } from '@nestjs/common';
import Stripe from 'stripe';
import { HandlePaymentFailedUseCase } from './use-cases/handle-payment-failed.use-case';
import { HandlePaymentSucceededUseCase } from './use-cases/handle-payment-succeeded.use-case';
import { HandleRefundSucceededUseCase } from './use-cases/handle-refund-succeeded.use-case';

@Injectable()
export class WebhookService {
  constructor(
    private readonly handlePaymentSucceededUseCase: HandlePaymentSucceededUseCase,
    private readonly handlePaymentFailedUseCase: HandlePaymentFailedUseCase,
    private readonly handleRefundSucceededUseCase: HandleRefundSucceededUseCase,
  ) {}

  handlePaymentSucceeded(intent: Stripe.PaymentIntent) {
    return this.handlePaymentSucceededUseCase.execute(intent);
  }

  handlePaymentFailed(intent: Stripe.PaymentIntent) {
    return this.handlePaymentFailedUseCase.execute(intent);
  }

  handleRefundSucceeded(charge: Stripe.Charge) {
    return this.handleRefundSucceededUseCase.execute(charge);
  }
}

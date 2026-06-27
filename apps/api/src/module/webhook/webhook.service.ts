import { Injectable } from '@nestjs/common';
import Stripe from 'stripe';
import { HandleCheckoutSessionCompletedUseCase } from './use-cases/handle-checkout-session-completed.use-case';
import { HandlePaymentFailedUseCase } from './use-cases/handle-payment-failed.use-case';
import { HandlePaymentSucceededUseCase } from './use-cases/handle-payment-succeeded.use-case';
import { HandleRefundSucceededUseCase } from './use-cases/handle-refund-succeeded.use-case';

@Injectable()
export class WebhookService {
  constructor(
    private readonly handlePaymentSucceededUseCase: HandlePaymentSucceededUseCase,
    private readonly handlePaymentFailedUseCase: HandlePaymentFailedUseCase,
    private readonly handleRefundSucceededUseCase: HandleRefundSucceededUseCase,
    private readonly handleCheckoutSessionCompletedUseCase: HandleCheckoutSessionCompletedUseCase,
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

  handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
    return this.handleCheckoutSessionCompletedUseCase.execute(session);
  }
}

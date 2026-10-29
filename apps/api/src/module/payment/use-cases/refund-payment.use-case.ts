import { Injectable, Logger } from '@nestjs/common';
import { payment_status } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import Stripe from 'stripe';
import { PaymentRepository } from '../repositories/payment.repository';

@Injectable()
export class RefundPaymentUseCase {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly stripe: Stripe,
    private readonly logger: Logger,
  ) {}

  async execute(paymentId: string) {
    const payment = await this.paymentRepository.findPaymentById(paymentId);

    if (!payment) {
      throw new NotFoundError('Payment record not found');
    }

    if (payment.status !== payment_status.PAID) {
      throw new BadRequestError('Only PAID payments can be refunded');
    }

    if (!payment.transaction_id) {
      throw new BadRequestError('No transaction ID found for this payment');
    }

    try {
      if (payment.transaction_id.startsWith('pi_')) {
        return await this.stripe.refunds.create({
          payment_intent: payment.transaction_id,
        });
      }

      throw new BadRequestError(
        'Automated refund is only supported for Stripe payments',
      );
    } catch (error) {
      this.logger.error(`Refund failed for payment ${paymentId}`, error);
      throw new BadRequestError(`Refund failed: ${error.message || error}`);
    }
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { order_refund_status } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { OrderRefundRepository } from 'app/module/order-refund/repositories/order-refund.repository';
import { RefundResult } from 'app/module/order-refund/types/result';
import { RefundHelper } from './../utils/refund-hellper';

@Injectable()
export class RetryRefundUseCase {
  private readonly logger = new Logger(RetryRefundUseCase.name);

  constructor(
    private readonly orderRefundRepository: OrderRefundRepository,
    private readonly refundHelper: RefundHelper,
  ) {}

  async retryStripeRefund(refundIdOrCode: string): Promise<RefundResult> {
    const refund =
      await this.orderRefundRepository.findByIdOrCode(refundIdOrCode);

    if (!refund) {
      throw new NotFoundError('Refund');
    }

    if (
      refund.status !== order_refund_status.PENDING &&
      refund.status !== order_refund_status.FAILED
    ) {
      throw new BadRequestError(
        `Only PENDING or FAILED Stripe refunds can be retried. Current status: ${refund.status}`,
      );
    }

    if (refund.stripe_refund_id) {
      throw new BadRequestError('Refund already has a Stripe refund id');
    }

    if (refund.payment?.payment_method !== 'STRIPE') {
      throw new BadRequestError('Only Stripe refunds can be retried');
    }

    if (!refund.payment.transaction_id?.startsWith('pi_')) {
      throw new BadRequestError(
        'No Stripe payment intent found for this refund',
      );
    }

    if (refund.status === order_refund_status.FAILED) {
      await this.refundHelper.createRefundRecord(() =>
        this.orderRefundRepository.transaction((tx) =>
          this.orderRefundRepository.markRefundPending(tx, refund.id),
        ),
      );
    }

    const updatedRefund = await this.refundHelper.createStripeRefundForRecord(
      refund.id,
      refund.payment.transaction_id,
      refund.refund_amount,
      refund.order_refund_code,
    );

    return this.refundHelper.toResult(
      refund.order?.order_code ?? refund.order_id,
      updatedRefund,
    );
  }
}

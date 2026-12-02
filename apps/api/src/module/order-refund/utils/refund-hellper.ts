import { Injectable, Logger } from '@nestjs/common';
import { order_refund_status, order_refund_type, Prisma } from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import { OrderRefundRepository } from 'app/module/order-refund/repositories/order-refund.repository';
import { RefundResult } from 'app/module/order-refund/types/result';
import Stripe from 'stripe';

@Injectable()
export class RefundHelper {
  private readonly logger = new Logger(RefundHelper.name);

  constructor(
    private readonly orderRefundRepository: OrderRefundRepository,
    private readonly stripe: Stripe,
  ) {}
  async createStripeRefund(
    paymentIntentId: string,
    amount: Prisma.Decimal,
    orderRefundCode: string,
  ) {
    try {
      return await this.stripe.refunds.create(
        {
          payment_intent: paymentIntentId,
          amount: Math.round(amount.toNumber() * 100),
          metadata: {
            order_refund_code: orderRefundCode,
          },
        },
        {
          idempotencyKey: `order-refund-${orderRefundCode}`,
        },
      );
    } catch (error) {
      this.logger.error(`Stripe refund failed for ${paymentIntentId}`, error);
      const message = error instanceof Error ? error.message : String(error);
      throw new BadRequestError(`Refund failed: ${message}`);
    }
  }

  async createStripeRefundForRecord(
    refundId: string,
    paymentIntentId: string,
    amount: Prisma.Decimal,
    orderRefundCode: string,
  ) {
    try {
      const stripeRefund = await this.createStripeRefund(
        paymentIntentId,
        amount,
        orderRefundCode,
      );

      return await this.orderRefundRepository.transaction((tx) =>
        this.orderRefundRepository.updateRefundStripeId(
          tx,
          refundId,
          stripeRefund.id,
        ),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await this.orderRefundRepository.transaction((tx) =>
        this.orderRefundRepository.markRefundFailed(tx, refundId, message),
      );
      throw error;
    }
  }

  async createRefundRecord<T>(create: () => Promise<T>) {
    try {
      return await create();
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new BadRequestError('Order has a refund pending completion');
      }

      throw error;
    }
  }

  calculateItemRefundAmount(
    order: {
      subtotal: Prisma.Decimal;
      discount_amount: Prisma.Decimal;
    },
    item: {
      quantity: number;
      refunded_qty: number;
      refunded_amount: Prisma.Decimal | null;
      total_price: Prisma.Decimal;
    },
    quantity: number,
    options: { allowZeroAmount?: boolean } = {},
  ) {
    const lineTotal = new Prisma.Decimal(item.total_price);
    const subtotal = new Prisma.Decimal(order.subtotal);
    const productDiscount = Prisma.Decimal.min(
      new Prisma.Decimal(order.discount_amount ?? 0),
      subtotal,
    );
    const discountShare = subtotal.gt(0)
      ? lineTotal.div(subtotal).mul(productDiscount)
      : new Prisma.Decimal(0);
    const discountedLineTotal = Prisma.Decimal.max(
      lineTotal.minus(discountShare),
      new Prisma.Decimal(0),
    );
    const remainingQty = item.quantity - item.refunded_qty;
    const remainingAmount = discountedLineTotal.minus(
      item.refunded_amount ?? 0,
    );

    const hasInvalidRemainingAmount = options.allowZeroAmount
      ? remainingAmount.lt(0)
      : remainingAmount.lte(0);

    if (remainingQty <= 0 || hasInvalidRemainingAmount) {
      throw new BadRequestError(
        'This order item has no refundable amount left',
      );
    }

    return remainingAmount.div(remainingQty).mul(quantity).toDecimalPlaces(2);
  }

  getRemainingRefundAmount(order: {
    total_amount: Prisma.Decimal;
    refunds: { refund_amount: Prisma.Decimal; status: order_refund_status }[];
  }) {
    const refundedAmount = order.refunds
      .filter((refund) => refund.status === order_refund_status.COMPLETED)
      .reduce(
        (sum, refund) => sum.plus(refund.refund_amount),
        new Prisma.Decimal(0),
      );

    return new Prisma.Decimal(order.total_amount).minus(refundedAmount);
  }

  toResult(
    orderCode: string,
    refund: {
      id: string;
      order_refund_code: string;
      refund_type: order_refund_type;
      refund_amount: Prisma.Decimal;
      stripe_refund_id: string | null;
      status: order_refund_status;
    },
  ): RefundResult {
    return {
      order_code: orderCode,
      refund_id: refund.id,
      order_refund_code: refund.order_refund_code,
      refund_type: refund.refund_type,
      refund_amount: refund.refund_amount.toFixed(2),
      stripe_refund_id: refund.stripe_refund_id,
      status: refund.status,
    };
  }
}

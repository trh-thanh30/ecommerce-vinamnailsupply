import { Injectable, Logger } from '@nestjs/common';
import {
  order_refund_status,
  order_refund_type,
  payment_status,
} from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { InvoiceNumberAllocatorService } from 'app/module/order/services/invoice-number-allocator.service';
import { OrderNotificationService } from 'app/module/order/services/order-notification.service';
import { OrderRefundRepository } from '../repositories/order-refund.repository';

/**
 * Confirms a MANUAL_REVIEW refund (non-Stripe payments: COD, Bank Transfer).
 * Admin manually verifies the money was returned to the customer, then calls this.
 * Moves refund status: MANUAL_REVIEW → COMPLETED
 * Updates refund summary status separately from order fulfillment status.
 */
@Injectable()
export class ConfirmManualRefundUseCase {
  private readonly logger = new Logger(ConfirmManualRefundUseCase.name);

  constructor(
    private readonly orderRefundRepository: OrderRefundRepository,
    private readonly orderNotificationService: OrderNotificationService,
    private readonly invoiceNumberAllocator: InvoiceNumberAllocatorService,
  ) {}

  async execute(refundId: string, confirmedBy: string) {
    const refund = await this.orderRefundRepository.findById(refundId);

    if (!refund) {
      throw new NotFoundError('Refund not found');
    }

    if (refund.status !== order_refund_status.MANUAL_REVIEW) {
      throw new BadRequestError(
        `Only MANUAL_REVIEW refunds can be confirmed manually. Current status: ${refund.status}`,
      );
    }

    let orderWasCancelled = false;

    await this.orderRefundRepository.transaction(async (tx) => {
      await this.invoiceNumberAllocator.lockOrderForInvoiceWithTransaction(
        refund.order_id,
        tx,
      );

      // 1. Complete the refund record
      await this.orderRefundRepository.completeRefund(
        tx,
        refundId,
        confirmedBy,
      );

      for (const refundItem of refund.items ?? []) {
        await this.orderRefundRepository.markOrderItemRefunded(
          tx,
          refundItem.order_item_id,
          refundItem.quantity,
          refundItem.refund_amount,
        );

        if (
          refundItem.return_to_inventory &&
          refundItem.restock_quantity > 0 &&
          refundItem.order_item
        ) {
          await this.orderRefundRepository.returnInventoryForItem(
            tx,
            refund.order_id,
            refundItem.order_item,
            refundItem.restock_quantity,
          );
        }
      }

      // 2. Update order and payment status based on refund type
      if (refund.refund_type === order_refund_type.FULL) {
        if (refund.payment_id) {
          await this.markPaymentGroupStatus(
            tx,
            refund,
            payment_status.REFUNDED,
          );
        }

        await this.orderRefundRepository.markOrderFullyRefunded(
          tx,
          refund.order_id,
          refund.reason,
        );
        orderWasCancelled = true;

        // Reverse coupon & loyalty for full refunds (partial already handled at creation time)
        const order = await tx.order.findUnique({
          where: { id: refund.order_id },
          include: { coupon_usages: true },
        });
        if (order) {
          await this.orderRefundRepository.reverseCoupon(tx, order);
          await this.orderRefundRepository.reverseLoyalty(tx, order);
        }
      } else {
        // Partial: apply the approved item refund, then decide whether
        // the order/payment should be partial or fully refunded.
        const updatedOrder = await tx.order.findUnique({
          where: { id: refund.order_id },
          include: { items: true },
        });
        const allRefunded = updatedOrder?.items.every(
          (item) => item.refunded_qty >= item.quantity,
        );
        if (allRefunded) {
          if (refund.payment_id) {
            await this.markPaymentGroupStatus(
              tx,
              refund,
              payment_status.REFUNDED,
            );
          }

          await this.orderRefundRepository.markOrderFullyRefunded(
            tx,
            refund.order_id,
            refund.reason,
          );
          orderWasCancelled = true;
        } else {
          if (refund.payment_id) {
            await this.markPaymentGroupStatus(
              tx,
              refund,
              payment_status.PARTIALLY_REFUNDED,
            );
          }
          await this.orderRefundRepository.markOrderPartiallyRefunded(
            tx,
            refund.order_id,
          );
        }
      }

      await this.invoiceNumberAllocator.issueForRefundWithTransaction(
        refund.order_id,
        tx,
      );
    });

    this.logger.log(
      `Refund ${refundId} manually confirmed by ${confirmedBy}. ` +
        `Type: ${refund.refund_type}, Order: ${refund.order_id}`,
    );

    if (refund.notify_customer) {
      // Send notification (non-blocking)
      try {
        await this.orderNotificationService.sendRefundNotification(refundId);
      } catch (err) {
        this.logger.warn(
          `Refund notification failed for ${refundId}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    if (orderWasCancelled) {
      try {
        await this.orderNotificationService.sendOrderCancelledNotification(
          refund.order_id,
        );
      } catch (err) {
        this.logger.warn(
          `Order cancelled notification failed for ${refund.order_id}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    return { refund_id: refundId, status: order_refund_status.COMPLETED };
  }

  private markPaymentGroupStatus(
    tx: Parameters<OrderRefundRepository['markPaymentRefunded']>[0],
    refund: NonNullable<Awaited<ReturnType<OrderRefundRepository['findById']>>>,
    status: payment_status,
  ) {
    if (
      status !== payment_status.REFUNDED &&
      status !== payment_status.PARTIALLY_REFUNDED
    ) {
      throw new BadRequestError(`Unsupported refund payment status: ${status}`);
    }

    if (refund.payment?.group_ref) {
      return status === payment_status.REFUNDED
        ? this.orderRefundRepository.markPaymentGroupRefunded(
            tx,
            refund.payment.group_ref,
            refund.order_id,
          )
        : this.orderRefundRepository.markPaymentGroupPartiallyRefunded(
            tx,
            refund.payment.group_ref,
            refund.order_id,
          );
    }

    return status === payment_status.REFUNDED
      ? this.orderRefundRepository.markPaymentRefunded(tx, {
          paymentId: refund.payment_id!,
          gatewayRef: refund.order_id,
        })
      : this.orderRefundRepository.markPaymentPartiallyRefunded(tx, {
          paymentId: refund.payment_id!,
          gatewayRef: refund.order_id,
        });
  }
}

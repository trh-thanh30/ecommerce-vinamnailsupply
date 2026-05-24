import { Injectable, Logger } from '@nestjs/common';
import { order_refund_status, order_refund_type, Prisma } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import Stripe from 'stripe';
import { FullRefundDto, PartialRefundDto } from '../dto/order-refund.dto';
import { OrderRefundRepository } from '../repository/order-refund.repository';
import { GenerateOrderRefundUseCase } from './generate-order-refund.usecase';
import {
  assertAutomaticRefundSupported,
  assertRefundableItem,
  assertRefundableOrder,
} from './order-refund-business-rules';

type RefundResult = {
  order_code: string;
  refund_id: string;
  order_refund_code: string;
  refund_type: 'FULL' | 'PARTIAL';
  refund_amount: string;
  stripe_refund_id: string | null;
  status: order_refund_status;
};

@Injectable()
export class RefundOutOfStockUseCase {
  private readonly logger = new Logger(RefundOutOfStockUseCase.name);

  constructor(
    private readonly orderRefundRepository: OrderRefundRepository,
    private readonly generateOrderRefundUseCase: GenerateOrderRefundUseCase,
    private readonly stripe: Stripe,
  ) {}

  async fullByOrderCode(
    orderCode: string,
    dto: FullRefundDto,
    processedBy?: string,
  ): Promise<RefundResult> {
    const order =
      await this.orderRefundRepository.findRefundableOrder(orderCode);
    const payment = assertRefundableOrder(order);
    const isStripeRefund = assertAutomaticRefundSupported(payment);
    const refundAmount = this.getRemainingRefundAmount(order!);

    if (refundAmount.lte(0)) {
      throw new BadRequestError('Order has no refundable amount left');
    }

    const orderRefundCode =
      await this.generateOrderRefundUseCase.generateOrderRefundCode();

    const stripeRefund = isStripeRefund
      ? await this.createStripeRefund(
          payment.transaction_id!,
          refundAmount,
          orderRefundCode,
        )
      : null;

    const result = await this.orderRefundRepository.transaction(async (tx) => {
      const refund = await this.orderRefundRepository.createFullRefund(tx, {
        orderId: order!.id,
        orderRefundCode,
        paymentId: payment.id,
        reason: dto.reason,
        refundAmount,
        stripeRefundId: stripeRefund?.id ?? null,
        processedBy,
        items: order!.items.map((item) => ({
          order_item_id: item.id,
          quantity: item.quantity - item.refunded_qty,
          refund_amount: new Prisma.Decimal(item.total_price).minus(
            item.refunded_amount ?? 0,
          ),
          reason: dto.reason,
          return_to_inventory: dto.return_to_inventory === true,
          restock_quantity:
            dto.return_to_inventory === true
              ? item.quantity - item.refunded_qty
              : 0,
        })),
      });

      if (isStripeRefund) {
        await this.orderRefundRepository.markOrderFullyRefunded(
          tx,
          order!.id,
          dto.reason,
        );

        for (const item of order!.items) {
          const remainingQty = item.quantity - item.refunded_qty;
          if (remainingQty <= 0) continue;

          const remainingItemAmount = new Prisma.Decimal(
            item.total_price,
          ).minus(item.refunded_amount ?? 0);

          await this.orderRefundRepository.markOrderItemRefunded(
            tx,
            item.id,
            remainingQty,
            remainingItemAmount,
          );
          if (dto.return_to_inventory === true) {
            await this.orderRefundRepository.returnInventoryForItem(
              tx,
              order!.id,
              item,
              remainingQty,
            );
          }
        }

        await this.orderRefundRepository.reverseCoupon(tx, order!);
        await this.orderRefundRepository.reverseLoyalty(tx, order!);
      }

      return refund;
    });

    return this.toResult(order!.order_code, result);
  }

  async partialByOrderCode(
    orderCode: string,
    dto: PartialRefundDto,
    processedBy?: string,
  ): Promise<RefundResult> {
    const order =
      await this.orderRefundRepository.findRefundableOrder(orderCode);
    const payment = assertRefundableOrder(order);
    const isStripeRefund = assertAutomaticRefundSupported(payment);

    const itemById = new Map(order!.items.map((item) => [item.id, item]));
    const selectedItems = dto.items.map((input) => {
      const item = itemById.get(input.order_item_id);
      if (!item) {
        throw new BadRequestError(
          'Selected refund item does not belong to this order',
        );
      }

      const remainingQty = assertRefundableItem(item);
      if (input.quantity > remainingQty) {
        throw new BadRequestError(
          'Refund quantity exceeds remaining item quantity',
        );
      }

      const returnToInventory = input.return_to_inventory === true;
      const restockQuantity = returnToInventory
        ? (input.restock_quantity ?? input.quantity)
        : 0;

      if (restockQuantity > input.quantity) {
        throw new BadRequestError(
          'Restock quantity cannot exceed refund quantity',
        );
      }

      const refundAmount = new Prisma.Decimal(item.unit_price).mul(
        input.quantity,
      );

      return {
        item,
        quantity: input.quantity,
        refundAmount,
        returnToInventory,
        restockQuantity,
      };
    });

    const allRemainingItemsSelected = order!.items.every((item) => {
      const remainingQty = item.quantity - item.refunded_qty;
      if (remainingQty <= 0) return true;

      const selected = selectedItems.find(
        ({ item: selectedItem }) => selectedItem.id === item.id,
      );
      return selected && selected.quantity === remainingQty;
    });

    const refundAmount = selectedItems.reduce(
      (sum, selected) => sum.plus(selected.refundAmount),
      new Prisma.Decimal(0),
    );

    // For non-Stripe: no immediate Stripe call, status will be MANUAL_REVIEW
    const orderRefundCode =
      await this.generateOrderRefundUseCase.generateOrderRefundCode();

    const stripeRefund = isStripeRefund
      ? await this.createStripeRefund(
          payment.transaction_id!,
          refundAmount,
          orderRefundCode,
        )
      : null;

    const result = await this.orderRefundRepository.transaction(async (tx) => {
      const refund = await this.orderRefundRepository.createPartialRefund(tx, {
        orderId: order!.id,
        orderRefundCode,
        paymentId: payment.id,
        reason: dto.reason,
        refundAmount,
        stripeRefundId: stripeRefund?.id ?? null,
        processedBy,
        items: selectedItems.map(
          ({
            item,
            quantity,
            refundAmount,
            returnToInventory,
            restockQuantity,
          }) => ({
            order_item_id: item.id,
            quantity,
            refund_amount: refundAmount,
            reason: dto.reason,
            return_to_inventory: returnToInventory,
            restock_quantity: restockQuantity,
          }),
        ),
      });

      if (isStripeRefund) {
        for (const selected of selectedItems) {
          await this.orderRefundRepository.markOrderItemRefunded(
            tx,
            selected.item.id,
            selected.quantity,
            selected.refundAmount,
          );
          if (selected.returnToInventory && selected.restockQuantity > 0) {
            await this.orderRefundRepository.returnInventoryForItem(
              tx,
              order!.id,
              selected.item,
              selected.restockQuantity,
            );
          }
        }

        if (allRemainingItemsSelected) {
          await this.orderRefundRepository.markOrderFullyRefunded(
            tx,
            order!.id,
            dto.reason,
          );
          await this.orderRefundRepository.reverseCoupon(tx, order!);
          await this.orderRefundRepository.reverseLoyalty(tx, order!);
        } else {
          await this.orderRefundRepository.markOrderPartiallyRefunded(
            tx,
            order!.id,
          );
        }
      }

      return refund;
    });

    return this.toResult(order!.order_code, result);
  }

  async listByOrderCode(orderCode: string) {
    const order = await this.orderRefundRepository.findOrderIdByCode(orderCode);
    if (!order) {
      throw new BadRequestError('Order not found');
    }

    return this.orderRefundRepository.listByOrderId(order.id);
  }

  async listAll(query: {
    page: number;
    limit: number;
    q?: string;
    status?: order_refund_status;
    refund_type?: order_refund_type;
    sort_by?: 'created_at' | 'refund_amount' | 'status' | 'refund_type';
    sort?: 'asc' | 'desc';
  }) {
    return this.orderRefundRepository.listAll(query);
  }

  async findByIdOrCode(refundIdOrCode: string) {
    const refund =
      await this.orderRefundRepository.findByIdOrCode(refundIdOrCode);

    if (!refund) {
      throw new NotFoundError('Refund');
    }

    return refund;
  }

  private async createStripeRefund(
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
      throw new BadRequestError(`Refund failed: ${error.message || error}`);
    }
  }

  private getRemainingRefundAmount(order: {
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

  private toResult(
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

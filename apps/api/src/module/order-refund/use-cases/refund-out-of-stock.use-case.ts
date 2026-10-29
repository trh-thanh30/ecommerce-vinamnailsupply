import { Injectable, Logger } from '@nestjs/common';
import { order_refund_status, order_refund_type, Prisma } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { RefundResult } from 'app/module/order-refund/types/result';
import { RefundHelper } from 'app/module/order-refund/utils/refund-hellper';
import { FullRefundDto, PartialRefundDto } from '../dto/order-refund.dto';
import { OrderRefundRepository } from '../repositories/order-refund.repository';
import { GenerateOrderRefundUseCase } from './generate-order-refund.usecase';
import {
  assertAutomaticRefundSupported,
  assertRefundableItem,
  assertRefundableOrder,
} from './order-refund-business-rules';

@Injectable()
export class RefundOutOfStockUseCase {
  private readonly logger = new Logger(RefundOutOfStockUseCase.name);

  constructor(
    private readonly orderRefundRepository: OrderRefundRepository,
    private readonly generateOrderRefundUseCase: GenerateOrderRefundUseCase,
    private readonly refundHelper: RefundHelper,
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
    const refundAmount = this.refundHelper.getRemainingRefundAmount(order!);

    if (refundAmount.lte(0)) {
      throw new BadRequestError('Order has no refundable amount left');
    }

    const remainingItems = order!.items.flatMap((item) => {
      const remainingQty = item.quantity - item.refunded_qty;

      if (remainingQty <= 0) {
        return [];
      }

      const remainingAmount = this.refundHelper.calculateItemRefundAmount(
        order!,
        item,
        remainingQty,
      );

      return remainingAmount.gt(0)
        ? [{ item, remainingQty, remainingAmount }]
        : [];
    });

    if (remainingItems.length === 0) {
      throw new BadRequestError('Order has no refundable items left');
    }

    const orderRefundCode =
      await this.generateOrderRefundUseCase.generateOrderRefundCode();

    let result = await this.refundHelper.createRefundRecord(() =>
      this.orderRefundRepository.transaction(async (tx) => {
        const refund = await this.orderRefundRepository.createFullRefund(tx, {
          orderId: order!.id,
          orderRefundCode,
          paymentId: payment.id,
          reason: dto.reason,
          refundAmount,
          stripeRefundId: null,
          processedBy,
          notifyCustomer: dto.notify_customer ?? true,
          status: isStripeRefund
            ? order_refund_status.PENDING
            : order_refund_status.MANUAL_REVIEW,
          items: remainingItems.map(
            ({ item, remainingQty, remainingAmount }) => ({
              order_item_id: item.id,
              quantity: remainingQty,
              refund_amount: remainingAmount,
              reason: dto.reason,
              return_to_inventory: dto.return_to_inventory === true,
              restock_quantity:
                dto.return_to_inventory === true ? remainingQty : 0,
            }),
          ),
        });

        return refund;
      }),
    );

    if (isStripeRefund) {
      result = await this.refundHelper.createStripeRefundForRecord(
        result.id,
        payment.transaction_id!,
        refundAmount,
        orderRefundCode,
      );
    }

    return this.refundHelper.toResult(order!.order_code, result);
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
    const seenItemIds = new Set<string>();
    const selectedItems = dto.items.map((input) => {
      if (seenItemIds.has(input.order_item_id)) {
        throw new BadRequestError(
          'Duplicate refund item lines are not allowed',
        );
      }
      seenItemIds.add(input.order_item_id);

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

      const refundAmount = this.refundHelper.calculateItemRefundAmount(
        order!,
        item,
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

    const refundAmount = selectedItems.reduce(
      (sum, selected) => sum.plus(selected.refundAmount),
      new Prisma.Decimal(0),
    );

    // For non-Stripe: no immediate Stripe call, status will be MANUAL_REVIEW
    const orderRefundCode =
      await this.generateOrderRefundUseCase.generateOrderRefundCode();

    let result = await this.refundHelper.createRefundRecord(() =>
      this.orderRefundRepository.transaction(async (tx) => {
        const refund = await this.orderRefundRepository.createPartialRefund(
          tx,
          {
            orderId: order!.id,
            orderRefundCode,
            paymentId: payment.id,
            reason: dto.reason,
            refundAmount,
            stripeRefundId: null,
            processedBy,
            notifyCustomer: dto.notify_customer ?? true,
            status: isStripeRefund
              ? order_refund_status.PENDING
              : order_refund_status.MANUAL_REVIEW,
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
          },
        );

        return refund;
      }),
    );

    if (isStripeRefund) {
      result = await this.refundHelper.createStripeRefundForRecord(
        result.id,
        payment.transaction_id!,
        refundAmount,
        orderRefundCode,
      );
    }

    return this.refundHelper.toResult(order!.order_code, result);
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
}

import { Injectable } from '@nestjs/common';
import {
  Prisma,
  inventory_action,
  order_status,
  payment_status,
} from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { ConfirmAdminOrderDto } from '../dto/confirm-admin-order.dto';
import { OrderRepository } from '../repository/order.repository';
import { buildStatusUpdateData } from './order-business-rules';

const STOCK_PROCESSING_STATUSES = new Set<order_status>([
  order_status.PROCESSING,
  order_status.SHIPPING,
  order_status.DELIVERED,
]);

@Injectable()
export class ConfirmAdminOrderUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(orderCode: string, dto: ConfirmAdminOrderDto) {
    await this.orderRepository.transaction(async (tx) => {
      const order = await this.orderRepository.findAdminOrderForConfirmation(
        orderCode,
        tx,
      );

      if (!order) {
        throw new NotFoundError('Admin order not found');
      }

      const latestPayment = order.payments[0];
      const paidAt =
        dto.payment_status === payment_status.PAID
          ? new Date(dto.paid_at || Date.now())
          : null;
      const paymentData = {
        status: dto.payment_status,
        payment_method: dto.payment_method,
        amount: order.total_amount,
        transaction_id: dto.transaction_id?.trim() || null,
        paid_at: paidAt,
      };

      if (latestPayment) {
        await this.orderRepository.updatePayment(
          latestPayment.id,
          paymentData,
          tx,
        );
      } else {
        await this.orderRepository.createPayment(
          {
            order_id: order.id,
            ...paymentData,
          },
          tx,
        );
      }

      if (this.shouldProcessStock(order.status, dto.order_status)) {
        await this.processStockAndSoldCount(order, tx);
      }

      await this.orderRepository.updateByCode(
        orderCode,
        buildStatusUpdateData(dto.order_status),
        tx,
      );
    });

    return this.orderRepository.findAdminByCode(orderCode);
  }

  private shouldProcessStock(
    previousStatus: order_status,
    nextStatus: order_status,
  ) {
    return (
      !STOCK_PROCESSING_STATUSES.has(previousStatus) &&
      STOCK_PROCESSING_STATUSES.has(nextStatus)
    );
  }

  private async processStockAndSoldCount(
    order: NonNullable<
      Awaited<ReturnType<OrderRepository['findAdminOrderForConfirmation']>>
    >,
    tx: Prisma.TransactionClient,
  ) {
    for (const item of order.items) {
      const inventory = await this.orderRepository.findInventoryForOrderItem(
        item,
        tx,
      );

      if (inventory?.is_tracking) {
        if (inventory.quantity < item.quantity) {
          throw new BadRequestError(
            `${item.name} has insufficient stock. Available ${inventory.quantity}, requested ${item.quantity}`,
          );
        }

        const updated = await this.orderRepository.decrementInventoryQuantity(
          inventory.id,
          item.quantity,
          tx,
        );

        if (updated.product_id) {
          await this.orderRepository.decrementProductQuantity(
            updated.product_id,
            item.quantity,
            tx,
          );
        } else if (updated.variant_id) {
          await this.orderRepository.decrementVariantQuantity(
            updated.variant_id,
            item.quantity,
            tx,
          );
        }

        await this.orderRepository.createInventoryLog(
          {
            inventory_id: inventory.id,
            action: inventory_action.EXPORT,
            quantity: -item.quantity,
            before_qty: inventory.quantity,
            after_qty: updated.quantity,
            note: `Deducted by admin order confirmation for #${order.order_code}`,
            ref_id: order.id,
            created_by: order.created_by_id,
          },
          tx,
        );
      }

      if (item.product_id) {
        await this.orderRepository.incrementProductSoldCount(
          item.product_id,
          item.quantity,
          tx,
        );
      }

      if (item.combo_id) {
        await this.orderRepository.incrementComboSoldCount(
          item.combo_id,
          item.quantity,
          tx,
        );
      }
    }
  }
}

import { Injectable } from '@nestjs/common';
import { Prisma, inventory_action, order_status } from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import { OrderRepository } from '../repository/order.repository';
import { OrderAdminRepository } from '../repository/order-admin.repository';

const STOCK_PROCESSING_STATUSES = new Set<order_status>([
  order_status.PROCESSING,
  order_status.SHIPPING,
  order_status.DELIVERED,
]);

type AdminOrderForStock = NonNullable<
  Awaited<ReturnType<OrderAdminRepository['findForConfirmation']>>
>;

@Injectable()
export class ProcessAdminOrderStockUseCase {
  constructor(
    private readonly orderAdminRepository: OrderAdminRepository,
    private readonly orderRepository: OrderRepository,
  ) {}

  shouldProcess(previousStatus: order_status, nextStatus: order_status) {
    return (
      previousStatus !== order_status.CANCELLED &&
      !STOCK_PROCESSING_STATUSES.has(previousStatus) &&
      STOCK_PROCESSING_STATUSES.has(nextStatus)
    );
  }

  async execute(order: AdminOrderForStock, tx: Prisma.TransactionClient) {
    for (const item of order.items) {
      const inventory =
        await this.orderAdminRepository.findInventoryForOrderItem(item, tx);

      if (inventory?.is_tracking) {
        if (inventory.quantity < item.quantity) {
          throw new BadRequestError(
            `${item.name} has insufficient stock. Available ${inventory.quantity}, requested ${item.quantity}`,
          );
        }

        const updated =
          await this.orderAdminRepository.decrementInventoryQuantity(
            inventory.id,
            item.quantity,
            tx,
          );

        if (updated.product_id) {
          await this.orderAdminRepository.decrementProductQuantity(
            updated.product_id,
            item.quantity,
            tx,
          );
        } else if (updated.variant_id) {
          await this.orderAdminRepository.decrementVariantQuantity(
            updated.variant_id,
            item.quantity,
            tx,
          );
        }

        await this.orderAdminRepository.createInventoryLog(
          {
            inventory_id: inventory.id,
            action: inventory_action.EXPORT,
            quantity: -item.quantity,
            before_qty: inventory.quantity,
            after_qty: updated.quantity,
            note: `Deducted by admin order fulfillment for #${order.order_code}`,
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

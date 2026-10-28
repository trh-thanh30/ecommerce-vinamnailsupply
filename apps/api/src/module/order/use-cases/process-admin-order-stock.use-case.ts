import { Injectable } from '@nestjs/common';
import { Prisma, inventory_action, order_status } from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import { OrderRepository } from '../repositories/order.repository';
import { OrderAdminRepository } from '../repositories/order-admin.repository';

const STOCK_PROCESSING_STATUSES = new Set<order_status>([
  order_status.PROCESSING,
  order_status.SHIPPING,
  order_status.DELIVERED,
]);

type AdminOrderForStock = NonNullable<
  Awaited<ReturnType<OrderAdminRepository['findForConfirmation']>>
>;
type AdminOrderStockItem = AdminOrderForStock['items'][number];

type StockItemGroup = {
  representative: AdminOrderStockItem;
  quantity: number;
  lineCount: number;
};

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
    for (const group of this.groupStockItems(order.items)) {
      const item = group.representative;
      const inventory =
        await this.orderAdminRepository.findInventoryForOrderItem(item, tx);

      if (inventory?.is_tracking) {
        const updated =
          await this.orderAdminRepository.decrementInventoryQuantityIfAvailable(
            inventory.id,
            group.quantity,
            tx,
          );

        if (!updated) {
          const currentInventory =
            await this.orderAdminRepository.findInventoryById(inventory.id, tx);
          const duplicateLineContext =
            group.lineCount > 1 ? ` across ${group.lineCount} order lines` : '';
          throw new BadRequestError(
            `${item.name} has insufficient stock. Available ${currentInventory?.quantity ?? 0}, requested ${group.quantity}${duplicateLineContext}`,
          );
        }

        if (updated.product_id) {
          await this.orderAdminRepository.decrementProductQuantity(
            updated.product_id,
            group.quantity,
            tx,
          );
        } else if (updated.variant_id) {
          await this.orderAdminRepository.decrementVariantQuantity(
            updated.variant_id,
            group.quantity,
            tx,
          );
        }

        await this.orderAdminRepository.createInventoryLog(
          {
            inventory_id: inventory.id,
            action: inventory_action.EXPORT,
            quantity: -group.quantity,
            before_qty: updated.quantity + group.quantity,
            after_qty: updated.quantity,
            note: `Deducted by admin order fulfillment for #${order.order_code}`,
            ref_id: order.id,
            created_by: order.created_by_id,
          },
          tx,
        );
      }
    }

    for (const item of order.items) {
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

  private groupStockItems(items: AdminOrderStockItem[]) {
    const groups = new Map<string, StockItemGroup>();

    items.forEach((item) => {
      const stockKey = item.variant_id
        ? `variant:${item.variant_id}`
        : item.product_id
          ? `product:${item.product_id}`
          : `line:${item.id}`;
      const existing = groups.get(stockKey);

      if (existing) {
        existing.quantity += item.quantity;
        existing.lineCount += 1;
        return;
      }

      groups.set(stockKey, {
        representative: item,
        quantity: item.quantity,
        lineCount: 1,
      });
    });

    return groups.values();
  }
}

import { Injectable } from '@nestjs/common';
import { Prisma, inventory_action, order_status } from '@prisma/client';
import { InventoryService } from 'app/module/inventory/inventory.service';
import { OrderNotificationService } from 'app/module/order/services/order-notification.service';
import { PaymentRepository } from '../repositories/payment.repository';

@Injectable()
export class FulfillPaidOrderUseCase {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly inventoryService: InventoryService,
    private readonly orderNotificationService: OrderNotificationService,
  ) {}

  async execute(
    orderId: string,
    customerId: string | undefined,
    tx: Prisma.TransactionClient,
  ) {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: { status: true, order_code: true },
    });

    if (order?.status !== order_status.DELIVERED) {
      await this.paymentRepository.updateOrder(
        orderId,
        { status: order_status.PROCESSING },
        tx,
      );
    }

    const orderItems = await this.paymentRepository.findOrderItems(orderId, tx);
    const insufficientStockItems: Array<{
      name: string;
      requestedQty: number;
      availableQty: number;
    }> = [];

    for (const item of orderItems) {
      const inventory = await this.paymentRepository.findInventoryForOrderItem(
        item,
        tx,
      );

      if (inventory && inventory.is_tracking) {
        if (inventory.quantity < item.quantity) {
          insufficientStockItems.push({
            name: item.name,
            requestedQty: item.quantity,
            availableQty: inventory.quantity,
          });
          continue;
        }

        await this.inventoryService.updateStock(
          inventory.id,
          {
            action: inventory_action.EXPORT,
            quantity: item.quantity,
            note: `Automatically deducted after successful payment for order #${order?.order_code}`,
            ref_id: orderId,
          },
          undefined,
          tx,
        );
      }
    }

    if (insufficientStockItems.length > 0) {
      await this.orderNotificationService.sendAdminStockAlert(
        orderId,
        insufficientStockItems,
      );
    }

    if (!customerId) {
      return;
    }

    const cart = await this.paymentRepository.findCartByCustomer(
      customerId,
      tx,
    );

    if (!cart) {
      return;
    }

    for (const item of orderItems) {
      await this.paymentRepository.deleteCartItemByProduct(cart.id, item, tx);
    }
  }
}

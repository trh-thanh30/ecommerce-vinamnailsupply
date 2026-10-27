import { Injectable } from '@nestjs/common';
import { Prisma, inventory_action, order_status } from '@prisma/client';
import { InventoryService } from 'app/module/inventory/inventory.service';
import { WebhookRepository } from '../repositories/webhook.repository';

@Injectable()
export class FulfillWebhookPaidOrderUseCase {
  constructor(
    private readonly webhookRepository: WebhookRepository,
    private readonly inventoryService: InventoryService,
  ) {}

  async execute(
    orderId: string,
    customerId: string | undefined,
    tx: Prisma.TransactionClient,
  ) {
    const order = await this.webhookRepository.findOrderStatus(orderId, tx);

    if (order?.status !== order_status.DELIVERED) {
      await this.webhookRepository.updateOrderStatus(
        orderId,
        order_status.PROCESSING,
        tx,
      );
    }

    const orderItems = await this.webhookRepository.findOrderItems(orderId, tx);

    for (const item of orderItems) {
      const inventory = await this.webhookRepository.findInventoryForOrderItem(
        item,
        tx,
      );

      if (inventory && inventory.is_tracking) {
        await this.inventoryService.updateStock(
          inventory.id,
          {
            action: inventory_action.EXPORT,
            quantity: item.quantity,
            note: `Automatically deducted after successful payment for order #${orderId}`,
            ref_id: orderId,
          },
          undefined,
          tx,
        );
      }
    }

    if (!customerId) {
      return;
    }

    const cart = await this.webhookRepository.findCartByCustomer(
      customerId,
      tx,
    );

    if (!cart) {
      return;
    }

    for (const item of orderItems) {
      await this.webhookRepository.deleteCartItemByProduct(cart.id, item, tx);
    }
  }
}

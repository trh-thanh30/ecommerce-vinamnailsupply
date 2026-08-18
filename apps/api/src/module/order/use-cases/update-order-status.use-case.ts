import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { order_source, order_status } from '@prisma/client';
import { InvoiceNumberAllocatorService } from '../invoice-number-allocator.service';
import { OrderNotificationService } from '../order-notification.service';
import { OrderRepository } from '../repository/order.repository';
import {
  assertCanUpdateOrderStatus,
  assertPaymentReadyForFulfillment,
  buildStatusUpdateData,
} from './order-business-rules';
import { IncrementSoldCountForCompletedOrderUseCase } from './increment-sold-count-for-completed-order.use-case';
import { ProcessAdminOrderStockUseCase } from './process-admin-order-stock.use-case';
import { hasCodConfirmationInvoiceTrigger } from './invoice-issuance.policy';

@Injectable()
export class UpdateOrderStatusUseCase {
  private readonly logger = new Logger(UpdateOrderStatusUseCase.name);

  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly incrementSoldCountUseCase: IncrementSoldCountForCompletedOrderUseCase,
    private readonly orderNotificationService: OrderNotificationService,
    private readonly processAdminOrderStockUseCase: ProcessAdminOrderStockUseCase,
    private readonly invoiceNumberAllocator: InvoiceNumberAllocatorService,
  ) {}

  async byId(id: string, status: order_status) {
    const order = await this.orderRepository.findById(id);

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    assertCanUpdateOrderStatus(order, status);

    const updatedOrder = await this.orderRepository.transaction(async (tx) => {
      const updatedOrder = await this.orderRepository.updateById(
        id,
        buildStatusUpdateData(status),
        tx,
      );

      const payments = await this.orderRepository.findPaymentsByOrderId(
        order.id,
        tx,
      );
      if (hasCodConfirmationInvoiceTrigger(payments, status)) {
        await this.invoiceNumberAllocator.issueForOrderWithTransaction(
          order.id,
          tx,
        );
      }

      if (
        order.source !== order_source.ADMIN &&
        order.status !== order_status.DELIVERED
      ) {
        await this.incrementSoldCountUseCase.execute(
          updatedOrder.id,
          status,
          tx,
        );
      }

      return updatedOrder;
    });

    await this.sendCancelledNotificationIfNeeded(
      updatedOrder.id,
      order.status,
      status,
    );

    return updatedOrder;
  }

  async byCode(orderCode: string, status: order_status) {
    const order = await this.orderRepository.findByCode(orderCode);

    if (!order) {
      throw new NotFoundException(`Order with code ${orderCode} not found`);
    }

    assertCanUpdateOrderStatus(order, status);

    const updatedOrder = await this.orderRepository.transaction(async (tx) => {
      const adminOrder =
        order.source === order_source.ADMIN
          ? await this.orderRepository.findAdminOrderForConfirmation(
              orderCode,
              tx,
            )
          : null;

      if (adminOrder) {
        assertPaymentReadyForFulfillment(
          status,
          adminOrder.payments,
          adminOrder.total_amount,
        );
      }

      if (
        adminOrder &&
        this.processAdminOrderStockUseCase.shouldProcess(
          adminOrder.status,
          status,
        )
      ) {
        await this.processAdminOrderStockUseCase.execute(adminOrder, tx);
      }

      const updatedOrder = await this.orderRepository.updateByCode(
        orderCode,
        buildStatusUpdateData(status),
        tx,
      );

      const payments =
        adminOrder?.payments ??
        (await this.orderRepository.findPaymentsByOrderId(order.id, tx));
      if (hasCodConfirmationInvoiceTrigger(payments, status)) {
        await this.invoiceNumberAllocator.issueForOrderWithTransaction(
          order.id,
          tx,
        );
      }

      if (
        order.source !== order_source.ADMIN &&
        order.status !== order_status.DELIVERED
      ) {
        await this.incrementSoldCountUseCase.execute(
          updatedOrder.id,
          status,
          tx,
        );
      }

      return updatedOrder;
    });

    await this.sendCancelledNotificationIfNeeded(
      updatedOrder.id,
      order.status,
      status,
    );

    return updatedOrder;
  }

  private async sendCancelledNotificationIfNeeded(
    orderId: string,
    previousStatus: order_status,
    nextStatus: order_status,
  ) {
    if (
      previousStatus === nextStatus ||
      nextStatus !== order_status.CANCELLED
    ) {
      return;
    }

    try {
      await this.orderNotificationService.sendOrderCancelledNotification(
        orderId,
      );
    } catch (error) {
      this.logger.warn(
        `Order cancelled notification failed for ${orderId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}

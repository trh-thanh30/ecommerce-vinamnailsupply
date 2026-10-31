import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { order_source, order_status } from '@prisma/client';
import { InvoiceNumberAllocatorService } from '../services/invoice-number-allocator.service';
import { OrderNotificationService } from '../services/order-notification.service';
import { OrderAdminRepository } from '../repositories/order-admin.repository';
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
    private readonly orderAdminRepository: OrderAdminRepository,
    private readonly incrementSoldCountUseCase: IncrementSoldCountForCompletedOrderUseCase,
    private readonly orderNotificationService: OrderNotificationService,
    private readonly processAdminOrderStockUseCase: ProcessAdminOrderStockUseCase,
    private readonly invoiceNumberAllocator: InvoiceNumberAllocatorService,
  ) {}

  async byId(id: string, status: order_status) {
    const order = await this.orderAdminRepository.findById(id);

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    let previousStatus = order.status;
    const updatedOrder = await this.orderAdminRepository.transaction(
      async (tx) => {
        await this.invoiceNumberAllocator.lockOrderForInvoiceWithTransaction(
          order.id,
          tx,
        );
        const currentOrder = await this.orderAdminRepository.findById(
          order.id,
          tx,
        );

        if (!currentOrder) {
          throw new NotFoundException(`Order with ID ${id} not found`);
        }

        previousStatus = currentOrder.status;
        assertCanUpdateOrderStatus(currentOrder, status);

        const updatedOrder = await this.orderAdminRepository.updateById(
          id,
          buildStatusUpdateData(
            status,
            currentOrder.status,
            currentOrder.metadata,
          ),
          tx,
        );

        await this.orderAdminRepository.syncItemFulfillmentByOrderStatus(
          updatedOrder.id,
          status,
          tx,
        );

        const payments = await this.orderAdminRepository.findPaymentsByOrderId(
          currentOrder.id,
          tx,
        );

        if (hasCodConfirmationInvoiceTrigger(payments, status)) {
          await this.invoiceNumberAllocator.issueForOrderWithTransaction(
            currentOrder.id,
            tx,
          );
        }

        if (
          currentOrder.source !== order_source.ADMIN &&
          currentOrder.status !== order_status.DELIVERED
        ) {
          await this.incrementSoldCountUseCase.execute(
            updatedOrder.id,
            status,
            tx,
          );
        }

        return updatedOrder;
      },
    );

    await this.sendCancelledNotificationIfNeeded(
      updatedOrder.id,
      previousStatus,
      status,
    );

    return updatedOrder;
  }

  async byCode(orderCode: string, status: order_status) {
    const order = await this.orderAdminRepository.findByCode(orderCode);

    if (!order) {
      throw new NotFoundException(`Order with code ${orderCode} not found`);
    }

    let previousStatus = order.status;
    const updatedOrder = await this.orderAdminRepository.transaction(
      async (tx) => {
        await this.invoiceNumberAllocator.lockOrderForInvoiceWithTransaction(
          order.id,
          tx,
        );
        const currentOrder = await this.orderAdminRepository.findByCode(
          orderCode,
          tx,
        );

        if (!currentOrder) {
          throw new NotFoundException(`Order with code ${orderCode} not found`);
        }

        previousStatus = currentOrder.status;
        assertCanUpdateOrderStatus(currentOrder, status);

        const adminOrder =
          currentOrder.source === order_source.ADMIN
            ? await this.orderAdminRepository.findForConfirmation(orderCode, tx)
            : null;
        const payments =
          adminOrder?.payments ??
          (await this.orderAdminRepository.findPaymentsByOrderId(
            currentOrder.id,
            tx,
          ));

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

        const updatedOrder = await this.orderAdminRepository.updateByCode(
          orderCode,
          buildStatusUpdateData(
            status,
            currentOrder.status,
            currentOrder.metadata,
          ),
          tx,
        );

        await this.orderAdminRepository.syncItemFulfillmentByOrderStatus(
          updatedOrder.id,
          status,
          tx,
        );

        if (hasCodConfirmationInvoiceTrigger(payments, status)) {
          await this.invoiceNumberAllocator.issueForOrderWithTransaction(
            currentOrder.id,
            tx,
          );
        }

        if (
          currentOrder.source !== order_source.ADMIN &&
          currentOrder.status !== order_status.DELIVERED
        ) {
          await this.incrementSoldCountUseCase.execute(
            updatedOrder.id,
            status,
            tx,
          );
        }

        return updatedOrder;
      },
    );

    await this.sendCancelledNotificationIfNeeded(
      updatedOrder.id,
      previousStatus,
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

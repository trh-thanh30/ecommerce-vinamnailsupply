import { Injectable } from '@nestjs/common';
import { Prisma, type User } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { UpdateOrderCustomerInfoDto } from '../dto/update-order-customer-info.dto';
import { isAdminOrderInvoiceField } from '../helpers/admin-order-edit.changes';
import { getAdminOrderEditCapability } from '../helpers/admin-order-edit.policy';
import { requireInvoiceCorrection } from '../helpers/invoice-correction';
import {
  appendOrderEditHistory,
  buildOrderEditChanges,
} from '../helpers/order-edit-metadata';
import { OrderAdminRepository } from '../repositories/order-admin.repository';

@Injectable()
export class UpdateOrderCustomerInfoUseCase {
  constructor(private readonly orderAdminRepository: OrderAdminRepository) {}

  async execute(
    orderCode: string,
    dto: UpdateOrderCustomerInfoDto,
    actor: User,
  ) {
    await this.orderAdminRepository.transaction(async (tx) => {
      const order = await this.orderAdminRepository.findByCodeForUpdate(
        orderCode,
        tx,
      );

      if (!order) {
        throw new NotFoundError('Order not found');
      }

      const capability = getAdminOrderEditCapability({
        ...order,
        payments: [],
      });
      if (!capability.can_edit) {
        throw new BadRequestError(
          capability.blocked_reason || 'This order cannot be edited',
          'ORDER_EDIT_BLOCKED',
        );
      }

      const data: Prisma.OrderUpdateInput = {};
      this.assignIfProvided(data, dto, 'receiver_name');
      this.assignIfProvided(data, dto, 'email');
      this.assignIfProvided(data, dto, 'receiver_phone');
      this.assignIfProvided(data, dto, 'shipping_address');
      this.assignIfProvided(data, dto, 'zip_code');
      this.assignIfProvided(data, dto, 'note');

      const changes = buildOrderEditChanges(
        {
          receiver_name: order.receiver_name,
          email: order.email,
          receiver_phone: order.receiver_phone,
          shipping_address: order.shipping_address,
          zip_code: order.zip_code,
          note: order.note,
        },
        data as Record<string, unknown>,
      );

      if (Object.keys(changes).length === 0) {
        return;
      }

      const reason =
        dto.edit_reason?.trim() ||
        'Customer information updated from Admin Order';
      let metadata = appendOrderEditHistory(order.metadata, {
        type: this.resolveChangeType(changes),
        actor,
        reason,
        changes,
      });
      const invoiceRelevantFields = Object.keys(changes).filter(
        isAdminOrderInvoiceField,
      );
      if (order.invoice_number?.trim() && invoiceRelevantFields.length) {
        metadata = requireInvoiceCorrection(metadata, {
          invoiceNumber: order.invoice_number,
          actor,
          reason,
          changedFields: invoiceRelevantFields,
        });
      }
      data.metadata = metadata;

      await this.orderAdminRepository.updateByCode(orderCode, data, tx);
    });

    return this.orderAdminRepository.findDetailsByCode(orderCode);
  }

  private resolveChangeType(changes: Record<string, unknown>) {
    const fields = Object.keys(changes);
    if (fields.every((field) => field === 'note')) {
      return 'ORDER_NOTE' as const;
    }
    if (
      fields.some(
        (field) => field === 'shipping_address' || field === 'zip_code',
      )
    ) {
      return 'SHIPPING_ADDRESS' as const;
    }

    return 'CUSTOMER_INFO' as const;
  }

  private assignIfProvided(
    data: Prisma.OrderUpdateInput,
    dto: UpdateOrderCustomerInfoDto,
    key: Exclude<keyof UpdateOrderCustomerInfoDto, 'edit_reason'>,
  ) {
    if (!Object.prototype.hasOwnProperty.call(dto, key)) return;

    const value = dto[key];
    data[key] = typeof value === 'string' ? value.trim() || null : null;
  }
}

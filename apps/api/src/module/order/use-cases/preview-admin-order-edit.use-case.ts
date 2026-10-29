import { Injectable } from '@nestjs/common';
import type { AdminOrderEditPreview } from '@repo/shared';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { UpdateAdminOrderDto } from '../dto/update-admin-order.dto';
import {
  ADMIN_ORDER_COMMERCIAL_FIELDS,
  getAdminOrderChangedFields,
  isAdminOrderInvoiceField,
} from '../helpers/admin-order-edit.changes';
import { getAdminOrderEditCapability } from '../helpers/admin-order-edit.policy';
import { OrderAdminRepository } from '../repositories/order-admin.repository';

@Injectable()
export class PreviewAdminOrderEditUseCase {
  constructor(private readonly orderAdminRepository: OrderAdminRepository) {}

  async execute(
    orderCode: string,
    dto: UpdateAdminOrderDto,
  ): Promise<AdminOrderEditPreview> {
    const order = await this.orderAdminRepository.findDetailsByCode(orderCode);

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    const capability = getAdminOrderEditCapability(order);
    const changedFields = getAdminOrderChangedFields(order, dto);

    if (!capability.can_edit && changedFields.length > 0) {
      throw new BadRequestError(
        capability.blocked_reason || 'This order cannot be edited',
        'ORDER_EDIT_BLOCKED',
      );
    }

    const disallowedFields = changedFields.filter(
      (field) => !capability.editable_fields.includes(field),
    );

    if (disallowedFields.length > 0) {
      throw new BadRequestError(
        `These fields cannot be edited for the current order: ${disallowedFields.join(', ')}`,
        'ORDER_EDIT_FIELDS_BLOCKED',
        { fields: disallowedFields },
      );
    }

    const commercialChange = changedFields.some((field) =>
      ADMIN_ORDER_COMMERCIAL_FIELDS.has(field),
    );
    const itemChange = changedFields.includes('items');
    const invoiceChange = changedFields.some(isAdminOrderInvoiceField);

    return {
      ...capability,
      impacts: {
        inventory: capability.impacts.inventory && itemChange,
        payment:
          (capability.impacts.payment && commercialChange) ||
          changedFields.includes('payment_method'),
        invoice: capability.impacts.invoice && invoiceChange,
      },
      changed_fields: changedFields,
    };
  }
}

import { Injectable } from '@nestjs/common';
import type { AdminOrderEditPreview } from '@repo/shared';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { UpdateAdminOrderDto } from '../dto/update-admin-order.dto';
import { getAdminOrderEditCapability } from '../helpers/admin-order-edit.policy';
import { OrderAdminRepository } from '../repository/order-admin.repository';

const COMMERCIAL_FIELDS = new Set(['items', 'discount_amount', 'shipping_fee']);
const EDIT_FIELDS = new Set([
  'items',
  'customer_id',
  'address_id',
  'receiver_name',
  'email',
  'receiver_phone',
  'shipping_address',
  'zip_code',
  'discount_amount',
  'shipping_fee',
  'note',
]);

type AdminOrderEditField = Exclude<
  keyof UpdateAdminOrderDto,
  'expected_updated_at' | 'edit_reason'
>;

function isAdminOrderEditField(field: string): field is AdminOrderEditField {
  return EDIT_FIELDS.has(field);
}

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
    const changedFields = this.getChangedFields(order, dto);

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
      COMMERCIAL_FIELDS.has(field),
    );
    const itemChange = changedFields.includes('items');

    return {
      ...capability,
      impacts: {
        inventory: capability.impacts.inventory && itemChange,
        payment: capability.impacts.payment && commercialChange,
        invoice: capability.impacts.invoice && commercialChange,
      },
      changed_fields: changedFields,
    };
  }

  private getChangedFields(
    order: NonNullable<
      Awaited<ReturnType<OrderAdminRepository['findDetailsByCode']>>
    >,
    dto: UpdateAdminOrderDto,
  ) {
    return Object.keys(dto)
      .filter(isAdminOrderEditField)
      .filter((field) => {
        if (field === 'items') {
          return this.itemsChanged(order.items, dto.items);
        }

        const requestedValue = dto[field];
        const currentValue = order[field];

        if (field === 'discount_amount' || field === 'shipping_fee') {
          return Number(requestedValue) !== Number(currentValue);
        }

        return (requestedValue ?? null) !== (currentValue ?? null);
      });
  }

  private itemsChanged(
    currentItems: Array<{
      id: string;
      product_id: string | null;
      variant_id: string | null;
      quantity: number;
      unit_price: unknown;
      line_note: string | null;
    }>,
    requestedItems?: UpdateAdminOrderDto['items'],
  ) {
    if (!requestedItems) return false;

    const current = currentItems.map((item) => ({
      order_item_id: item.id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
      unit_price: Number(item.unit_price),
      line_note: item.line_note ?? null,
    }));
    const requested = requestedItems.map((item) => ({
      order_item_id: item.order_item_id ?? null,
      product_id: item.product_id,
      variant_id: item.variant_id ?? null,
      quantity: item.quantity,
      unit_price: Number(item.unit_price),
      line_note: item.line_note ?? null,
    }));

    return JSON.stringify(current) !== JSON.stringify(requested);
  }
}

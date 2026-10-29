import { Injectable } from '@nestjs/common';
import {
  payment_method,
  payment_status,
  Prisma,
  type User,
} from '@prisma/client';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from 'app/common/response';
import { UpdateAdminOrderDto } from '../dto/update-admin-order.dto';
import {
  ADMIN_ORDER_COMMERCIAL_FIELDS,
  getAdminOrderChangedFields,
  isAdminOrderInvoiceField,
  type AdminOrderEditField,
} from '../helpers/admin-order-edit.changes';
import { requireInvoiceCorrection } from '../helpers/invoice-correction';
import {
  getAdminOrderEditCapability,
  getEditableOrderPayment,
} from '../helpers/admin-order-edit.policy';
import {
  appendOrderEditHistory,
  buildOrderEditChanges,
} from '../helpers/order-edit-metadata';
import { withInvoiceStatus } from '../helpers/invoice-lifecycle';
import { OrderAdminRepository } from '../repositories/order-admin.repository';
import { AdminOrderCalculationService } from '../services/admin-order-calculation.service';
import type { AdminOrderPricingTotals } from '../services/admin-order-calculation.service';
import { AdminOrderInventoryReconciliationService } from '../services/admin-order-inventory-reconciliation.service';
import {
  AdminOrderPaymentReconciliationService,
  type AdminOrderPaymentReconciliationResult,
} from '../services/admin-order-payment-reconciliation.service';

type LockedOrder = NonNullable<
  Awaited<ReturnType<OrderAdminRepository['findDetailsByCodeForUpdate']>>
>;

type ResolvedOrderEditItem = {
  order_item_id?: string;
  product_id: string | null;
  variant_id?: string | null;
  quantity: number;
  unit_price: number;
  line_note?: string | null;
};

@Injectable()
export class UpdateAdminOrderUseCase {
  constructor(
    private readonly orderAdminRepository: OrderAdminRepository,
    private readonly calculationService: AdminOrderCalculationService,
    private readonly inventoryReconciliationService: AdminOrderInventoryReconciliationService,
    private readonly paymentReconciliationService: AdminOrderPaymentReconciliationService,
  ) {}

  async execute(orderCode: string, dto: UpdateAdminOrderDto, actor: User) {
    const orderId = await this.orderAdminRepository.transaction(async (tx) => {
      const order = await this.orderAdminRepository.findDetailsByCodeForUpdate(
        orderCode,
        tx,
      );
      if (!order) {
        throw new NotFoundError('Order not found');
      }

      this.assertFreshVersion(order, dto.expected_updated_at);

      const changedFields = getAdminOrderChangedFields(order, dto);
      if (changedFields.length === 0) return order.id;
      const editReason = dto.edit_reason?.trim() || '';

      const capability = this.assertEditAllowed(order, changedFields);
      if (
        changedFields.includes('payment_method') &&
        dto.payment_method === payment_method.CASH_ON_DELIVERY &&
        order.fulfillment_method === 'PICKUP'
      ) {
        throw new BadRequestError(
          'Cash on delivery requires shipping.',
          'ORDER_EDIT_PAYMENT_METHOD_BLOCKED',
        );
      }
      this.assertOwnedItemIds(order, dto);
      await this.validateRelations(order, dto, changedFields, tx);

      const commercialChange = changedFields.some((field) =>
        ADMIN_ORDER_COMMERCIAL_FIELDS.has(field),
      );
      const itemChange = changedFields.includes('items');
      const itemCalculation = itemChange
        ? await this.calculateUpdatedOrder(order, dto, changedFields, tx)
        : null;
      const calculation = commercialChange
        ? (itemCalculation ??
          this.calculateStoredOrderPricing(order, dto, changedFields))
        : null;

      const inventoryReconciliation =
        itemCalculation && capability.impacts.inventory
          ? await this.inventoryReconciliationService.reconcile(
              order,
              itemCalculation.items,
              actor,
              tx,
            )
          : null;

      const totalChanged =
        calculation &&
        this.toPence(calculation.totalAmount) !==
          this.toPence(order.total_amount);
      const paymentReconciliation =
        calculation && totalChanged && capability.impacts.payment
          ? await this.paymentReconciliationService.reconcile(
              order,
              calculation.totalAmount,
              tx,
            )
          : null;

      if (itemCalculation) {
        await this.orderAdminRepository.replaceOrderItems(
          order.id,
          this.resolveRequestedItems(order, dto),
          itemCalculation.items,
          tx,
        );
      }

      if (changedFields.includes('payment_method')) {
        const payment = getEditableOrderPayment(order);
        const method = dto.payment_method!;
        if (payment) {
          await this.orderAdminRepository.updatePayment(
            payment.id!,
            { payment_method: method },
            tx,
          );
        } else {
          await this.orderAdminRepository.createPayment(
            {
              order_id: order.id,
              status: payment_status.PENDING,
              payment_method: method,
              amount: new Prisma.Decimal(
                calculation?.totalAmount ?? order.total_amount,
              ),
            },
            tx,
          );
        }
      }

      const data = this.buildUpdateData(order, dto, changedFields, calculation);
      const auditAt = new Date();
      let metadata = appendOrderEditHistory(order.metadata, {
        type: this.resolveChangeType(changedFields),
        actor,
        reason: editReason,
        changes: this.buildAuditChanges(
          order,
          dto,
          changedFields,
          calculation,
          itemCalculation,
        ),
        now: auditAt,
      });
      if (inventoryReconciliation?.adjustedLineCount) {
        metadata = appendOrderEditHistory(metadata, {
          type: 'INVENTORY_RECONCILIATION',
          actor,
          reason: editReason,
          now: auditAt,
          changes: buildOrderEditChanges(
            { inventory_delta_units: 0, adjusted_stock_lines: 0 },
            {
              inventory_delta_units:
                inventoryReconciliation.inventoryDeltaUnits,
              adjusted_stock_lines: inventoryReconciliation.adjustedLineCount,
            },
          ),
        });
      }
      if (paymentReconciliation) {
        metadata = appendOrderEditHistory(metadata, {
          type: 'PAYMENT_RECONCILIATION',
          actor,
          reason: editReason,
          changes: this.buildPaymentAuditChanges(paymentReconciliation),
          now: auditAt,
        });
      }
      const invoiceRelevantFields = changedFields.filter(
        isAdminOrderInvoiceField,
      );
      if (order.invoice_number?.trim() && invoiceRelevantFields.length) {
        metadata = requireInvoiceCorrection(metadata, {
          invoiceNumber: order.invoice_number,
          actor,
          reason: editReason,
          changedFields: invoiceRelevantFields,
          requiredAt: auditAt,
        });
      }
      data.metadata = metadata;

      await this.orderAdminRepository.updateEditableOrder(order.id, data, tx);
      return order.id;
    });

    const updatedOrder =
      await this.orderAdminRepository.findDetailsById(orderId);
    if (!updatedOrder) {
      throw new NotFoundError('Order not found');
    }

    return withInvoiceStatus(updatedOrder);
  }

  private assertFreshVersion(order: LockedOrder, expectedUpdatedAt: string) {
    const expected = new Date(expectedUpdatedAt).getTime();
    if (order.updated_at.getTime() !== expected) {
      throw new ConflictError(
        'This order was updated by another user. Refresh and try again.',
        'ORDER_EDIT_CONFLICT',
        { current_updated_at: order.updated_at.toISOString() },
      );
    }
  }

  private assertEditAllowed(
    order: LockedOrder,
    changedFields: AdminOrderEditField[],
  ) {
    const capability = getAdminOrderEditCapability(order);
    if (!capability.can_edit) {
      throw new BadRequestError(
        capability.blocked_reason || 'This order cannot be edited',
        'ORDER_EDIT_BLOCKED',
      );
    }

    const disallowed = changedFields.filter(
      (field) => !capability.editable_fields.includes(field),
    );
    if (disallowed.length) {
      throw new BadRequestError(
        `These fields cannot be edited for the current order: ${disallowed.join(', ')}`,
        'ORDER_EDIT_FIELDS_BLOCKED',
        { fields: disallowed },
      );
    }

    return capability;
  }

  private assertOwnedItemIds(order: LockedOrder, dto: UpdateAdminOrderDto) {
    if (!dto.items) return;

    const currentIds = new Set(order.items.map((item) => item.id));
    const requestedIds = dto.items.flatMap((item) =>
      item.order_item_id ? [item.order_item_id] : [],
    );
    const duplicateIds = requestedIds.filter(
      (id, index) => requestedIds.indexOf(id) !== index,
    );
    const invalidIds = requestedIds.filter((id) => !currentIds.has(id));

    if (duplicateIds.length || invalidIds.length) {
      throw new BadRequestError(
        'One or more order item IDs are invalid for this order.',
        'ORDER_EDIT_INVALID_ITEM',
        { item_ids: [...new Set([...duplicateIds, ...invalidIds])] },
      );
    }
  }

  private async validateRelations(
    order: LockedOrder,
    dto: UpdateAdminOrderDto,
    changedFields: AdminOrderEditField[],
    tx: Prisma.TransactionClient,
  ) {
    const customerChanged = changedFields.includes('customer_id');
    const addressChanged = changedFields.includes('address_id');
    if (!customerChanged && !addressChanged) return;

    const customerId = customerChanged ? dto.customer_id : order.customer_id;
    const addressId = addressChanged ? dto.address_id : order.address_id;

    if (customerChanged && customerId) {
      const customer = await this.orderAdminRepository.findCustomerForOrder(
        customerId,
        tx,
      );
      if (!customer) throw new NotFoundError('Customer not found');
    }

    if (customerChanged && !addressChanged && order.address_id) {
      throw new BadRequestError(
        'address_id must be provided when changing the customer.',
        'ORDER_EDIT_ADDRESS_REQUIRED',
      );
    }

    if (addressId) {
      if (!customerId) {
        throw new BadRequestError(
          'An address cannot be linked without a customer.',
          'ORDER_EDIT_CUSTOMER_REQUIRED',
        );
      }
      const address = await this.orderAdminRepository.findCustomerAddress(
        customerId,
        addressId,
        tx,
      );
      if (!address) throw new NotFoundError('Address not found');
    }
  }

  private calculateUpdatedOrder(
    order: LockedOrder,
    dto: UpdateAdminOrderDto,
    changedFields: AdminOrderEditField[],
    tx: Prisma.TransactionClient,
  ) {
    const items = this.resolveRequestedItems(order, dto);
    if (items.some((item) => !item.product_id)) {
      throw new BadRequestError(
        'Combo order lines cannot be commercially edited yet.',
        'ORDER_EDIT_UNSUPPORTED_ITEM',
      );
    }

    return this.calculationService.calculateEdit(
      {
        items: items.map((item) => ({
          product_id: item.product_id!,
          variant_id: item.variant_id,
          quantity: item.quantity,
          unit_price: Number(item.unit_price),
          line_note: item.line_note,
          ...(item.order_item_id ? { order_item_id: item.order_item_id } : {}),
        })),
        discount_amount: changedFields.includes('discount_amount')
          ? dto.discount_amount!
          : Number(order.discount_amount),
        shipping_fee: changedFields.includes('shipping_fee')
          ? dto.shipping_fee!
          : Number(order.shipping_fee),
      },
      tx,
    );
  }

  private calculateStoredOrderPricing(
    order: LockedOrder,
    dto: UpdateAdminOrderDto,
    changedFields: AdminOrderEditField[],
  ) {
    return this.calculationService.calculateSnapshotPricing({
      items: order.items.map((item) => ({
        unit_price: Number(item.unit_price),
        quantity: item.quantity,
        tax_rate: Number(item.tax_rate),
      })),
      discount_amount: changedFields.includes('discount_amount')
        ? dto.discount_amount!
        : Number(order.discount_amount),
      shipping_fee: changedFields.includes('shipping_fee')
        ? dto.shipping_fee!
        : Number(order.shipping_fee),
    });
  }

  private resolveRequestedItems(
    order: LockedOrder,
    dto: UpdateAdminOrderDto,
  ): ResolvedOrderEditItem[] {
    return (
      dto.items ??
      order.items.map((item) => ({
        order_item_id: item.id,
        product_id: item.product_id,
        variant_id: item.variant_id,
        quantity: item.quantity,
        unit_price: Number(item.unit_price),
        line_note: item.line_note,
      }))
    );
  }

  private buildUpdateData(
    order: LockedOrder,
    dto: UpdateAdminOrderDto,
    changedFields: AdminOrderEditField[],
    calculation: AdminOrderPricingTotals | null,
  ): Prisma.OrderUncheckedUpdateInput {
    const data: Prisma.OrderUncheckedUpdateInput = {};
    const scalarFields = [
      'customer_id',
      'address_id',
      'receiver_name',
      'email',
      'receiver_phone',
      'shipping_address',
      'zip_code',
      'note',
    ] as const;

    scalarFields.forEach((field) => {
      if (changedFields.includes(field)) data[field] = dto[field] ?? null;
    });

    if (calculation) {
      data.subtotal = new Prisma.Decimal(calculation.subtotal);
      data.discount_amount = new Prisma.Decimal(calculation.discountAmount);
      data.shipping_fee = new Prisma.Decimal(calculation.shippingFee);
      data.vat_enabled = calculation.vatEnabled;
      data.vat_rate = new Prisma.Decimal(calculation.vatRate);
      data.vat_amount = new Prisma.Decimal(calculation.vatAmount);
      data.total_amount = new Prisma.Decimal(calculation.totalAmount);
    }

    if (changedFields.includes('created_at')) {
      data.created_at = new Date(dto.created_at!);
    }

    return data;
  }

  private buildAuditChanges(
    order: LockedOrder,
    dto: UpdateAdminOrderDto,
    changedFields: AdminOrderEditField[],
    calculation: AdminOrderPricingTotals | null,
    itemCalculation: Awaited<
      ReturnType<AdminOrderCalculationService['calculateEdit']>
    > | null,
  ) {
    const before: Record<string, unknown> = {};
    const after: Record<string, unknown> = {};

    changedFields.forEach((field) => {
      if (field === 'items') {
        before.items = JSON.stringify(this.auditItemSnapshot(order.items));
        after.items = JSON.stringify(
          itemCalculation
            ? itemCalculation.items.map((item) => ({
                product_id: item.productId,
                variant_id: item.variantId,
                name: item.name,
                sku: item.sku,
                quantity: item.quantity,
                unit_price: item.unitPrice,
                line_note: item.lineNote,
              }))
            : this.auditItemSnapshot(this.resolveRequestedItems(order, dto)),
        );
        return;
      }
      if (field === 'payment_method') {
        before.payment_method =
          order.payments.find(
            (payment) => payment.status !== payment_status.DUPLICATE,
          )?.payment_method ?? null;
        after.payment_method = dto.payment_method;
        return;
      }
      if (field === 'created_at') {
        before.created_at = order.created_at.toISOString();
        after.created_at = new Date(dto.created_at!).toISOString();
        return;
      }
      before[field] =
        field === 'discount_amount' || field === 'shipping_fee'
          ? Number(order[field])
          : order[field];
      after[field] = dto[field];
    });

    if (calculation) {
      before.total_amount = Number(order.total_amount);
      after.total_amount = calculation.totalAmount;
      before.vat_amount = Number(order.vat_amount);
      after.vat_amount = calculation.vatAmount;
    }

    return buildOrderEditChanges(before, after);
  }

  private auditItemSnapshot(
    items: Array<{
      product_id: string | null;
      variant_id?: string | null;
      name?: string;
      sku?: string | null;
      quantity: number;
      unit_price: unknown;
      line_note?: string | null;
    }>,
  ) {
    return items.map((item) => ({
      product_id: item.product_id,
      variant_id: item.variant_id ?? null,
      name: item.name ?? null,
      sku: item.sku ?? null,
      quantity: item.quantity,
      unit_price: Number(item.unit_price),
      line_note: item.line_note ?? null,
    }));
  }

  private resolveChangeType(changedFields: AdminOrderEditField[]) {
    if (changedFields.includes('items')) return 'ORDER_ITEMS' as const;
    if (changedFields.includes('payment_method'))
      return 'PAYMENT_METHOD' as const;
    if (changedFields.includes('created_at')) return 'ORDER_DATE' as const;
    if (
      changedFields.includes('discount_amount') ||
      changedFields.includes('shipping_fee')
    ) {
      return 'PRICING' as const;
    }
    if (
      changedFields.includes('shipping_address') ||
      changedFields.includes('zip_code') ||
      changedFields.includes('address_id')
    ) {
      return 'SHIPPING_ADDRESS' as const;
    }
    if (changedFields.every((field) => field === 'note')) {
      return 'ORDER_NOTE' as const;
    }
    return 'CUSTOMER_INFO' as const;
  }

  private buildPaymentAuditChanges(
    result: AdminOrderPaymentReconciliationResult,
  ) {
    return buildOrderEditChanges(
      {
        order_total: result.previousOrderTotal,
        allocated_amount: result.previousAllocatedAmount,
        outstanding_balance: result.balanceBefore,
        pending_payment_synced: false,
        payment_link_invalidated: false,
      },
      {
        order_total: result.nextOrderTotal,
        allocated_amount: result.nextAllocatedAmount,
        outstanding_balance: result.balanceAfter,
        pending_payment_synced: result.pendingPaymentUpdated,
        payment_link_invalidated: result.paymentLinkInvalidated,
      },
    );
  }

  private toPence(value: unknown) {
    return Math.round(Number(value || 0) * 100);
  }
}

import { Injectable } from '@nestjs/common';
import {
  inventory_action,
  Prisma,
  order_source,
  order_status,
  product_status,
} from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { buildOrderItemFulfillmentUpdate } from '../helpers/order-item-fulfillment';

type DbClient = Prisma.TransactionClient | PrismaService;

@Injectable()
export class OrderAdminRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  createOrder(
    data: Prisma.OrderUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.order.create({ data });
  }

  createAddress(
    data: Prisma.AddressUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.address.create({ data });
  }

  findCustomerForOrder(customerId: string, client: DbClient = this.prisma) {
    return client.customer.findUnique({
      where: { id: customerId },
      include: {
        user: { select: { full_name: true } },
        addresses: {
          orderBy: [{ is_default: 'desc' }, { created_at: 'desc' }],
          take: 1,
        },
      },
    });
  }

  findCustomerAddress(
    customerId: string,
    addressId: string,
    client: DbClient = this.prisma,
  ) {
    return client.address.findFirst({
      where: { id: addressId, customer_id: customerId },
    });
  }

  findOrderProducts(
    items: Array<{ product_id: string; variant_id?: string | null }>,
    client: DbClient = this.prisma,
  ) {
    const productIds = [...new Set(items.map((item) => item.product_id))];

    return client.product.findMany({
      where: {
        id: { in: productIds },
        is_deleted: false,
        status: product_status.ACTIVE,
      },
      include: {
        tax_category: true,
        variants: {
          where: {
            is_deleted: false,
            is_active: true,
          },
        },
      },
    });
  }

  searchCustomers(q: string, take: number) {
    return this.prisma.customer.findMany({
      where: {
        OR: [
          { email: { contains: q, mode: 'insensitive' } },
          { username: { contains: q, mode: 'insensitive' } },
          { phone: { contains: q, mode: 'insensitive' } },
          {
            user: {
              full_name: {
                contains: q,
                mode: 'insensitive',
              },
            },
          },
        ],
      },
      take,
      orderBy: { updated_at: 'desc' },
      include: {
        user: { select: { full_name: true } },
        _count: {
          select: { addresses: true },
        },
        addresses: {
          where: { is_default: true },
          orderBy: [{ is_default: 'desc' }, { created_at: 'desc' }],
          take: 1,
        },
      },
    });
  }

  searchProducts(q: string, take: number) {
    return this.prisma.product.findMany({
      where: {
        is_deleted: false,
        status: product_status.ACTIVE,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { sku: { contains: q, mode: 'insensitive' } },
          { barcode: { contains: q, mode: 'insensitive' } },
          {
            variants: {
              some: {
                is_deleted: false,
                OR: [
                  { name: { contains: q, mode: 'insensitive' } },
                  { sku: { contains: q, mode: 'insensitive' } },
                  { barcode: { contains: q, mode: 'insensitive' } },
                ],
              },
            },
          },
        ],
      },
      take,
      orderBy: { updated_at: 'desc' },
      include: {
        tax_category: true,
        variants: {
          where: { is_deleted: false, is_active: true },
          include: { inventory: true },
        },
        inventory: true,
      },
    });
  }

  list(query: {
    where: Record<string, any>;
    skip: number;
    take: number;
    orderBy: Record<string, 'asc' | 'desc'>[];
  }) {
    const { where, skip, take, orderBy } = query;

    return Promise.all([
      this.prisma.order.findMany({
        where,
        take,
        skip,
        orderBy,
        include: {
          items: { orderBy: { position: 'asc' } },
          payments: {
            orderBy: {
              created_at: 'desc',
            },
          },
          address: {
            select: {
              email: true,
            },
          },
          customer: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  full_name: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);
  }

  findById(id: string, client: DbClient = this.prisma) {
    return client.order.findUnique({
      where: { id },
    });
  }

  findByCode(orderCode: string, client: DbClient = this.prisma) {
    return client.order.findUnique({
      where: { order_code: orderCode },
    });
  }

  async findByCodeForUpdate(
    orderCode: string,
    client: Prisma.TransactionClient,
  ) {
    const [lockedOrder] = await client.$queryRaw<Array<{ id: string }>>(
      Prisma.sql`
        SELECT "id"
        FROM "order"
        WHERE "order_code" = ${orderCode}
        FOR UPDATE
      `,
    );

    if (!lockedOrder) {
      return null;
    }

    return client.order.findUnique({
      where: { id: lockedOrder.id },
    });
  }

  async findDetailsByCodeForUpdate(
    orderCode: string,
    client: Prisma.TransactionClient,
  ) {
    const order = await this.findByCodeForUpdate(orderCode, client);
    if (!order) return null;

    await this.lockPaymentsForOrder(order.id, client);
    return this.findDetailsById(order.id, client);
  }

  lockPaymentsForOrder(orderId: string, client: Prisma.TransactionClient) {
    return client.$queryRaw<Array<{ id: string }>>(Prisma.sql`
      SELECT "id"
      FROM "payment"
      WHERE "order_id" = ${orderId}::uuid
      FOR UPDATE
    `);
  }

  async findHardDeleteContextByCode(
    orderCode: string,
    client: Prisma.TransactionClient,
  ) {
    const [lockedOrder] = await client.$queryRaw<Array<{ id: string }>>(
      Prisma.sql`
        SELECT "id"
        FROM "order"
        WHERE "order_code" = ${orderCode}
        FOR UPDATE
      `,
    );

    if (!lockedOrder) {
      return null;
    }

    await client.$queryRaw<Array<{ id: string }>>(Prisma.sql`
      SELECT "id"
      FROM "payment"
      WHERE "order_id" = ${lockedOrder.id}::uuid
      FOR UPDATE
    `);

    return client.order.findUnique({
      where: { id: lockedOrder.id },
      select: {
        id: true,
        order_code: true,
        status: true,
        total_amount: true,
        payments: {
          orderBy: { created_at: 'desc' },
          select: {
            payment_method: true,
            status: true,
            amount: true,
            group_ref: true,
          },
        },
      },
    });
  }

  unlinkOrderItemReviews(orderId: string, client: Prisma.TransactionClient) {
    return client.review.updateMany({
      where: {
        order_item: {
          is: { order_id: orderId },
        },
      },
      data: { order_item_id: null },
    });
  }

  hardDeleteById(orderId: string, client: Prisma.TransactionClient) {
    return client.order.delete({ where: { id: orderId } });
  }

  findDetailsById(id: string, client: DbClient = this.prisma) {
    return client.order.findUnique({
      where: { id },
      include: this.orderDetailsInclude(),
    });
  }

  findDetailsByCode(orderCode: string, client: DbClient = this.prisma) {
    return client.order.findUnique({
      where: { order_code: orderCode },
      include: this.orderDetailsInclude(),
    });
  }

  findByInvoiceNumber(invoiceNumber: string, client: DbClient = this.prisma) {
    return client.order.findUnique({
      where: { invoice_number: invoiceNumber },
      select: { id: true },
    });
  }

  findPaymentsForInvoicePolicy(
    orderId: string,
    client: DbClient = this.prisma,
  ) {
    return client.payment.findMany({
      where: { order_id: orderId },
      orderBy: { created_at: 'desc' },
      select: {
        status: true,
        payment_method: true,
        amount: true,
        group_ref: true,
      },
    });
  }

  updateInvoiceNumber(
    orderId: string,
    invoiceNumber: string,
    issuedAt: Date,
    client: DbClient = this.prisma,
  ) {
    return client.order.update({
      where: { id: orderId },
      data: {
        invoice_number: invoiceNumber,
        invoice_issued_at: issuedAt,
      },
    });
  }

  createInvoiceNumberChange(
    data: Prisma.InvoiceNumberChangeUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.invoiceNumberChange.create({ data });
  }

  findForConfirmation(orderCode: string, client: DbClient = this.prisma) {
    return client.order.findFirst({
      where: { order_code: orderCode, source: order_source.ADMIN },
      include: {
        items: { orderBy: { position: 'asc' } },
        payments: {
          orderBy: { created_at: 'desc' },
        },
      },
    });
  }

  findForPayment(orderCode: string, client: DbClient = this.prisma) {
    return client.order.findUnique({
      where: { order_code: orderCode },
      include: {
        payments: {
          orderBy: { created_at: 'desc' },
        },
      },
    });
  }

  findPaymentsByOrderId(orderId: string, client: DbClient = this.prisma) {
    return client.payment.findMany({
      where: { order_id: orderId },
      orderBy: { created_at: 'desc' },
    });
  }

  findForPaymentLink(orderCode: string, client: DbClient = this.prisma) {
    return client.order.findFirst({
      where: { order_code: orderCode, source: order_source.ADMIN },
      include: {
        items: { orderBy: { position: 'asc' } },
        payments: {
          orderBy: { created_at: 'desc' },
        },
      },
    });
  }

  updateById(
    id: string,
    data: Prisma.OrderUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.order.update({ where: { id }, data });
  }

  updateByCode(
    orderCode: string,
    data: Prisma.OrderUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.order.update({ where: { order_code: orderCode }, data });
  }

  async syncItemFulfillmentByOrderStatus(
    orderId: string,
    status: order_status,
    client: DbClient = this.prisma,
  ) {
    const items = await client.orderItem.findMany({
      where: { order_id: orderId },
      select: {
        id: true,
        quantity: true,
        refunded_qty: true,
        cancelled_qty: true,
        shipped_qty: true,
        delivered_qty: true,
        fulfillment_status: true,
      },
    });

    for (const item of items) {
      await client.orderItem.update({
        where: { id: item.id },
        data: buildOrderItemFulfillmentUpdate(status, item),
      });
    }
  }

  updateEditableOrder(
    orderId: string,
    data: Prisma.OrderUncheckedUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.order.update({ where: { id: orderId }, data });
  }

  async replaceOrderItems(
    orderId: string,
    requestedItems: Array<{ order_item_id?: string }>,
    calculatedItems: Array<{
      productId: string;
      variantId: string | null;
      name: string;
      sku: string | null;
      attributes: Prisma.InputJsonObject;
      imageUrl: string | null;
      unitPrice: number;
      quantity: number;
      totalPrice: number;
      lineNote: string | null;
      taxCategoryId: string | null;
      taxCategoryCode: string | null;
      taxCategoryName: string | null;
      taxRate: number;
      taxAmount: number;
      taxLabel: string;
    }>,
    client: Prisma.TransactionClient,
  ) {
    const retainedIds = requestedItems.flatMap((item) =>
      item.order_item_id ? [item.order_item_id] : [],
    );

    await client.orderItem.deleteMany({
      where: {
        order_id: orderId,
        ...(retainedIds.length ? { id: { notIn: retainedIds } } : {}),
      },
    });

    if (retainedIds.length) {
      await client.$executeRaw(Prisma.sql`
        UPDATE "order_item"
        SET "position" = -"position" - 1
        WHERE "order_id" = ${orderId}::uuid
          AND "id" IN (${Prisma.join(retainedIds.map((id) => Prisma.sql`${id}::uuid`))})
      `);
    }

    for (const [position, calculated] of calculatedItems.entries()) {
      const requested = requestedItems[position];
      const data = {
        product_id: calculated.productId,
        variant_id: calculated.variantId,
        combo_id: null,
        name: calculated.name,
        sku: calculated.sku,
        attributes: calculated.attributes,
        image_url: calculated.imageUrl,
        unit_price: new Prisma.Decimal(calculated.unitPrice),
        quantity: calculated.quantity,
        total_price: new Prisma.Decimal(calculated.totalPrice),
        line_note: calculated.lineNote,
        position,
        tax_category_id: calculated.taxCategoryId,
        tax_category_code: calculated.taxCategoryCode,
        tax_category_name: calculated.taxCategoryName,
        tax_rate: new Prisma.Decimal(calculated.taxRate),
        tax_amount: new Prisma.Decimal(calculated.taxAmount),
        tax_label: calculated.taxLabel,
      };

      if (requested?.order_item_id) {
        await client.orderItem.update({
          where: { id: requested.order_item_id },
          data,
        });
      } else {
        await client.orderItem.create({
          data: { order_id: orderId, ...data },
        });
      }
    }
  }

  groupStats() {
    return this.prisma.order.groupBy({
      by: ['status'],
      _count: {
        id: true,
      },
      _sum: {
        total_amount: true,
      },
    });
  }

  groupRefundStats() {
    return this.prisma.order.groupBy({
      by: ['refund_status'],
      _count: {
        id: true,
      },
    });
  }

  findInventoryForOrderItem(
    item: { product_id: string | null; variant_id: string | null },
    client: DbClient = this.prisma,
  ) {
    return client.inventory.findFirst({
      where: item.variant_id
        ? { variant_id: item.variant_id }
        : { product_id: item.product_id },
    });
  }

  createInventoryLog(
    data: Prisma.InventoryLogUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.inventoryLog.create({ data });
  }

  async decrementInventoryQuantityIfAvailable(
    inventoryId: string,
    quantity: number,
    client: DbClient = this.prisma,
  ) {
    const result = await client.inventory.updateMany({
      where: {
        id: inventoryId,
        quantity: { gte: quantity },
      },
      data: { quantity: { decrement: quantity } },
    });

    if (result.count === 0) {
      return null;
    }

    return client.inventory.findUniqueOrThrow({
      where: { id: inventoryId },
    });
  }

  incrementInventoryQuantity(
    inventoryId: string,
    quantity: number,
    client: DbClient = this.prisma,
  ) {
    return client.inventory.update({
      where: { id: inventoryId },
      data: { quantity: { increment: quantity } },
    });
  }

  findInventoryById(inventoryId: string, client: DbClient = this.prisma) {
    return client.inventory.findUnique({
      where: { id: inventoryId },
    });
  }

  async findProcessedInventoryQuantityForOrder(
    inventoryId: string,
    orderId: string,
    client: DbClient = this.prisma,
  ) {
    const result = await client.inventoryLog.aggregate({
      where: {
        inventory_id: inventoryId,
        ref_id: orderId,
        action: { in: [inventory_action.EXPORT, inventory_action.RETURN] },
      },
      _sum: { quantity: true },
    });

    return Math.max(0, -(result._sum.quantity ?? 0));
  }

  decrementProductQuantity(
    productId: string,
    quantity: number,
    client: DbClient = this.prisma,
  ) {
    return client.product.update({
      where: { id: productId },
      data: { quantity: { decrement: quantity } },
    });
  }

  decrementVariantQuantity(
    variantId: string,
    quantity: number,
    client: DbClient = this.prisma,
  ) {
    return client.productVariant.update({
      where: { id: variantId },
      data: { quantity: { decrement: quantity } },
    });
  }

  adjustProductQuantity(
    productId: string,
    delta: number,
    client: DbClient = this.prisma,
  ) {
    return client.product.update({
      where: { id: productId },
      data: {
        quantity:
          delta >= 0 ? { increment: delta } : { decrement: Math.abs(delta) },
      },
    });
  }

  adjustVariantQuantity(
    variantId: string,
    delta: number,
    client: DbClient = this.prisma,
  ) {
    return client.productVariant.update({
      where: { id: variantId },
      data: {
        quantity:
          delta >= 0 ? { increment: delta } : { decrement: Math.abs(delta) },
      },
    });
  }

  adjustProductSoldCount(
    productId: string,
    delta: number,
    client: DbClient = this.prisma,
  ) {
    return client.product.update({
      where: { id: productId },
      data: {
        sold_count:
          delta >= 0 ? { increment: delta } : { decrement: Math.abs(delta) },
      },
    });
  }

  adjustComboSoldCount(
    comboId: string,
    delta: number,
    client: DbClient = this.prisma,
  ) {
    return client.combo.update({
      where: { id: comboId },
      data: {
        sold_count:
          delta >= 0 ? { increment: delta } : { decrement: Math.abs(delta) },
      },
    });
  }

  createPayment(
    data: Prisma.PaymentUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.payment.create({ data });
  }

  updatePayment(
    id: string,
    data: Prisma.PaymentUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.payment.update({ where: { id }, data });
  }

  findForInvoiceEmail(orderCode: string) {
    return this.prisma.order.findUnique({
      where: { order_code: orderCode },
      include: {
        address: { select: { email: true } },
        customer: { select: { email: true } },
      },
    });
  }

  async claimInvoiceEmailAttempt(
    orderId: string,
    invoiceNumber: string,
    invoiceEmail: Prisma.InputJsonObject,
    expectedRevisionId: string | null,
  ) {
    const metadataPatch = JSON.stringify({ invoiceEmail });
    const activeAfter = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const [updatedOrder] = await this.prisma.$queryRaw<
      Array<{
        order_code: string;
        invoice_number: string | null;
        metadata: Prisma.JsonValue | null;
      }>
    >(Prisma.sql`
      UPDATE "order"
      SET
        "metadata" = COALESCE("metadata", '{}'::jsonb) || CAST(${metadataPatch} AS jsonb),
        "updated_at" = NOW()
      WHERE "id" = ${orderId}::uuid
        AND "invoice_number" = ${invoiceNumber}
        AND COALESCE("metadata"->'invoiceCorrection'->>'revisionId', '') = COALESCE(${expectedRevisionId}::text, '')
        AND NOT (
          COALESCE("metadata"->'invoiceEmail'->>'status', '') = 'QUEUED'
          AND COALESCE("metadata"->'invoiceEmail'->>'invoiceNumber', '') = ${invoiceNumber}
          AND COALESCE("metadata"->'invoiceEmail'->>'trackingId', '') <> ''
          AND COALESCE("metadata"->'invoiceEmail'->>'lastQueuedAt', '') >= ${activeAfter}
        )
      RETURNING "order_code", "invoice_number", "metadata"
    `);

    return updatedOrder;
  }

  async updateInvoiceEmailDeliveryMetadata(
    orderId: string,
    trackingId: string,
    invoiceNumber: string,
    patch: Prisma.InputJsonObject,
  ) {
    const metadataPatch = JSON.stringify(patch);

    return this.prisma.$executeRaw(Prisma.sql`
      UPDATE "order"
      SET
        "metadata" = jsonb_set(
          COALESCE("metadata", '{}'::jsonb),
          '{invoiceEmail}',
          COALESCE("metadata"->'invoiceEmail', '{}'::jsonb) || CAST(${metadataPatch} AS jsonb),
          true
        ),
        "updated_at" = NOW()
      WHERE "id" = ${orderId}::uuid
        AND "metadata"->'invoiceEmail'->>'trackingId' = ${trackingId}
        AND "metadata"->'invoiceEmail'->>'invoiceNumber' = ${invoiceNumber}
    `);
  }

  private orderDetailsInclude() {
    return {
      items: { orderBy: { position: 'asc' as const } },
      payments: {
        orderBy: {
          created_at: 'desc' as const,
        },
      },
      refunds: {
        orderBy: {
          created_at: 'desc' as const,
        },
        include: {
          items: true,
        },
      },
      address: {
        select: {
          email: true,
        },
      },
      customer: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              full_name: true,
            },
          },
        },
      },
      created_by: {
        select: {
          id: true,
          email: true,
          full_name: true,
        },
      },
      invoice_number_changes: {
        orderBy: { created_at: 'desc' as const },
        include: {
          changed_by: {
            select: {
              id: true,
              email: true,
              full_name: true,
            },
          },
        },
      },
    };
  }
}

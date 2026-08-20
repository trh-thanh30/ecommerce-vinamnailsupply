import { Injectable } from '@nestjs/common';
import {
  Prisma,
  order_source,
  payment_status,
  product_status,
} from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

type DbClient = Prisma.TransactionClient | PrismaService;

@Injectable()
export class OrderRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  findLastOrderCode(prefix: string) {
    return this.prisma.order.findFirst({
      where: {
        order_code: {
          startsWith: prefix,
        },
      },
      orderBy: {
        order_code: 'desc',
      },
    });
  }

  findCustomerTier(customerId: string, client: DbClient = this.prisma) {
    return client.customer.findUnique({
      where: { id: customerId },
      select: { customer_tier: true },
    });
  }

  create(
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

  findCustomerForAdminOrder(
    customerId: string,
    client: DbClient = this.prisma,
  ) {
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

  findAdminOrderProducts(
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

  listForCustomer(
    customerId: string,
    query: {
      where: Record<string, unknown>;
      skip: number;
      take: number;
      orderBy: Record<string, 'asc' | 'desc'>;
    },
  ) {
    const { where, skip, take, orderBy } = query;
    const finalWhere = {
      ...where,
      customer_id: customerId,
    };

    return Promise.all([
      this.prisma.order.findMany({
        where: finalWhere,
        take,
        skip,
        orderBy,
        include: {
          items: {
            include: {
              product: {
                select: {
                  slug: true,
                },
              },
            },
          },
          payments: {
            orderBy: {
              created_at: 'desc',
            },
          },
          refunds: {
            orderBy: {
              created_at: 'desc',
            },
            include: {
              items: true,
            },
          },
        },
      }),
      this.prisma.order.count({ where: finalWhere }),
    ]);
  }

  findForCustomer(id: string, customerId: string) {
    return this.prisma.order.findUnique({
      where: { id, customer_id: customerId },
      include: {
        items: {
          include: {
            product: {
              select: {
                slug: true,
              },
            },
          },
        },
        payments: {
          orderBy: {
            created_at: 'desc',
          },
        },
        refunds: {
          orderBy: {
            created_at: 'desc',
          },
          include: {
            items: true,
          },
        },
      },
    });
  }

  findForCustomerByCode(orderCode: string, customerId: string) {
    return this.prisma.order.findFirst({
      where: { order_code: orderCode, customer_id: customerId },
      include: {
        items: {
          include: {
            product: {
              select: {
                slug: true,
              },
            },
          },
        },
        payments: {
          orderBy: {
            created_at: 'desc',
          },
        },
        refunds: {
          orderBy: {
            created_at: 'desc',
          },
          include: {
            items: true,
          },
        },
      },
    });
  }

  listAdmin(query: {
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
          items: true,
          payments: {
            orderBy: {
              created_at: 'desc',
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

  findAdminById(id: string) {
    return this.prisma.order.findUnique({
      where: { id },
      include: this.adminOrderInclude(),
    });
  }

  findAdminByCode(orderCode: string) {
    return this.prisma.order.findUnique({
      where: { order_code: orderCode },
      include: this.adminOrderInclude(),
    });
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

  findAdminOrderForConfirmation(
    orderCode: string,
    client: DbClient = this.prisma,
  ) {
    return client.order.findFirst({
      where: { order_code: orderCode, source: order_source.ADMIN },
      include: {
        items: true,
        payments: {
          orderBy: { created_at: 'desc' },
        },
      },
    });
  }

  findAdminOrderForPayment(orderCode: string, client: DbClient = this.prisma) {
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

  findAdminOrderForPaymentLink(
    orderCode: string,
    client: DbClient = this.prisma,
  ) {
    return client.order.findFirst({
      where: { order_code: orderCode, source: order_source.ADMIN },
      include: {
        items: true,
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

  findPaidPayment(orderId: string, client: DbClient = this.prisma) {
    return client.payment.findFirst({
      where: { order_id: orderId, status: payment_status.PAID },
      select: { id: true },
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

  decrementInventoryQuantity(
    inventoryId: string,
    quantity: number,
    client: DbClient = this.prisma,
  ) {
    return client.inventory.update({
      where: { id: inventoryId },
      data: { quantity: { decrement: quantity } },
    });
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

  findOrderItemsForSoldCount(orderId: string, client: DbClient = this.prisma) {
    return client.orderItem.findMany({
      where: { order_id: orderId },
      select: {
        product_id: true,
        combo_id: true,
        quantity: true,
      },
    });
  }

  incrementProductSoldCount(
    productId: string,
    quantity: number,
    client: DbClient = this.prisma,
  ) {
    return client.product.update({
      where: { id: productId },
      data: { sold_count: { increment: quantity } },
    });
  }

  incrementComboSoldCount(
    comboId: string,
    quantity: number,
    client: DbClient = this.prisma,
  ) {
    return client.combo.update({
      where: { id: comboId },
      data: { sold_count: { increment: quantity } },
    });
  }

  findForNotification(orderId: string) {
    return this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        address: true,
        customer: true,
        items: true,
        payments: {
          orderBy: { created_at: 'desc' },
        },
      },
    });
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

  updateMetadata(orderId: string, metadata: Prisma.InputJsonObject) {
    return this.prisma.order.update({
      where: { id: orderId },
      data: { metadata },
    });
  }

  findRefundForNotification(refundId: string) {
    return this.prisma.orderRefund.findUnique({
      where: { id: refundId },
      include: {
        order: {
          include: {
            address: true,
            customer: true,
            payments: {
              orderBy: { created_at: 'desc' },
            },
          },
        },
        payment: true,
        items: {
          include: {
            order_item: true,
          },
        },
      },
    });
  }

  findInvoiceByCode(orderCode: string) {
    return this.prisma.order.findUnique({
      where: { order_code: orderCode },
      include: {
        address: true,
        items: true,
        payments: {
          orderBy: { created_at: 'desc' },
        },
        customer: {
          include: {
            user: {
              select: {
                full_name: true,
              },
            },
          },
        },
      },
    });
  }

  findInvoiceByCodeForCustomer(orderCode: string, customerId: string) {
    return this.prisma.order.findFirst({
      where: { order_code: orderCode, customer_id: customerId },
      include: {
        address: true,
        items: true,
        payments: {
          orderBy: { created_at: 'desc' },
        },
        customer: {
          include: {
            user: {
              select: {
                full_name: true,
              },
            },
          },
        },
      },
    });
  }

  private adminOrderInclude() {
    return {
      items: true,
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

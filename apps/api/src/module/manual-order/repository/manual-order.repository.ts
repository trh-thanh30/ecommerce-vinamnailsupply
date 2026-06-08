import { Injectable } from '@nestjs/common';
import { Prisma, product_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

type DbClient = Prisma.TransactionClient | PrismaService;

export const manualOrderInclude = {
  customer: {
    include: {
      user: {
        select: {
          id: true,
          email: true,
          full_name: true,
        },
      },
      addresses: {
        orderBy: [{ is_default: 'desc' }, { created_at: 'desc' }],
        take: 1,
      },
    },
  },
  address: true,
  items: {
    orderBy: { created_at: 'asc' },
  },
  created_by: {
    select: {
      id: true,
      email: true,
      full_name: true,
    },
  },
  updated_by: {
    select: {
      id: true,
      email: true,
      full_name: true,
    },
  },
} satisfies Prisma.ManualOrderInclude;

@Injectable()
export class ManualOrderRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  findLastCode(field: 'manual_order_code' | 'invoice_number', prefix: string) {
    return this.prisma.manualOrder.findFirst({
      where: {
        [field]: {
          startsWith: prefix,
        },
      },
      orderBy: {
        [field]: 'desc',
      },
      select: {
        [field]: true,
      },
    });
  }

  findCustomer(id: string, client: DbClient = this.prisma) {
    return client.customer.findUnique({
      where: { id },
      include: {
        user: { select: { full_name: true } },
        addresses: {
          orderBy: [{ is_default: 'desc' }, { created_at: 'desc' }],
          take: 1,
        },
      },
    });
  }

  findAddress(id: string, customerId: string, client: DbClient = this.prisma) {
    return client.address.findFirst({
      where: { id, customer_id: customerId },
    });
  }

  createAddress(
    data: Prisma.AddressUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.address.create({ data });
  }

  updateAddress(
    id: string,
    data: Prisma.AddressUncheckedUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.address.update({
      where: { id },
      data,
    });
  }

  findInvoiceNumber(invoiceNumber: string, excludeId?: string) {
    return this.prisma.manualOrder.findFirst({
      where: {
        invoice_number: invoiceNumber,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
  }

  create(
    data: Prisma.ManualOrderUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.manualOrder.create({
      data,
      include: manualOrderInclude,
    });
  }

  update(
    id: string,
    data: Prisma.ManualOrderUncheckedUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.manualOrder.update({
      where: { id },
      data,
      include: manualOrderInclude,
    });
  }

  findByCode(code: string) {
    return this.prisma.manualOrder.findUnique({
      where: { manual_order_code: code },
      include: manualOrderInclude,
    });
  }

  findByCodeForInvoice(code: string) {
    return this.prisma.manualOrder.findUnique({
      where: { manual_order_code: code },
      include: manualOrderInclude,
    });
  }

  list(query: {
    where: Prisma.ManualOrderWhereInput;
    skip: number;
    take: number;
    orderBy: Prisma.ManualOrderOrderByWithRelationInput[];
  }) {
    const { where, skip, take, orderBy } = query;

    return Promise.all([
      this.prisma.manualOrder.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          customer: {
            select: {
              id: true,
              username: true,
              email: true,
              phone: true,
              user: { select: { full_name: true } },
            },
          },
          items: true,
        },
      }),
      this.prisma.manualOrder.count({ where }),
    ]);
  }

  groupStats() {
    return this.prisma.manualOrder.groupBy({
      by: ['status'],
      _count: {
        id: true,
      },
      _sum: {
        total_amount: true,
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
        addresses: {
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
}

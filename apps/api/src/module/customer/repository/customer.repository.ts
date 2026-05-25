import { Injectable } from '@nestjs/common';
import { Customer, Prisma, customer_tier, user_role } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import {
  CustomerListOrderBy,
  CustomerListQuery,
  CustomerOrdersQuery,
  customerUserSelect,
} from '../customer.types';
import { CreateCustomerDto } from '../dto/create-customer.dto';
import { UpdateCustomerDto } from '../dto/update-customer.dto';

@Injectable()
export class CustomerRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  findUserByUniqueIdentity(
    dto: Pick<CreateCustomerDto, 'email' | 'username' | 'phone'>,
  ) {
    return this.prisma.user.findFirst({
      where: {
        OR: [
          { email: dto.email },
          { username: dto.username },
          { phone: dto.phone },
        ],
      },
    });
  }

  findById(id: string) {
    return this.prisma.customer.findUnique({ where: { id } });
  }

  findByIdWithUser(id: string) {
    return this.prisma.customer.findUnique({
      where: { id },
      include: { user: true },
    });
  }

  findByUserId(userId: string) {
    return this.prisma.customer.findFirst({
      where: { user_id: userId },
    });
  }

  findGuestById(guestId: string) {
    return this.prisma.customer.findUnique({
      where: { id: guestId },
    });
  }

  findUnlinkedByEmailOrPhone(email?: string, phone?: string) {
    return this.prisma.customer.findFirst({
      where: {
        OR: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])],
        user_id: null,
      },
    });
  }

  linkCustomerToUser(customerId: string, userId: string) {
    return this.prisma.customer.update({
      where: { id: customerId },
      data: {
        user_id: userId,
        is_guest: false,
        last_seen_at: new Date(),
      },
    });
  }

  createUserCustomer(data: {
    userId: string;
    email?: string;
    phone?: string;
    username?: string;
  }) {
    return this.prisma.customer.create({
      data: {
        user_id: data.userId,
        email: data.email || '',
        phone: data.phone || '',
        username: data.username || 'User',
        is_guest: false,
        last_seen_at: new Date(),
      },
    });
  }

  updateGuestLastSeen(customer: Customer) {
    return this.prisma.customer.update({
      where: { id: customer.id },
      data: {
        is_guest: !customer.user_id,
        last_seen_at: new Date(),
      },
    });
  }

  createGuest(guestId: string) {
    return this.prisma.customer.create({
      data: {
        id: guestId,
        email: '',
        phone: '',
        username: 'Guest',
        is_guest: true,
        last_seen_at: new Date(),
      },
    });
  }

  createCustomerWithUser(dto: CreateCustomerDto, hashedPassword: string) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: dto.email,
          username: dto.username,
          password: hashedPassword,
          avatar_url: dto.avatar_url,
          phone: dto.phone,
          full_name: dto.full_name,
          role: user_role.USER,
        },
      });

      return tx.customer.create({
        data: {
          user_id: user.id,
          email: dto.email,
          username: dto.username,
          phone: dto.phone,
          loyalty_enabled: dto.loyalty_enabled ?? false,
          customer_tier: dto.customer_tier ?? customer_tier.MEMBER,
        },
        include: {
          user: {
            select: customerUserSelect,
          },
        },
      });
    });
  }

  async findMany(query: CustomerListQuery) {
    const { where, skip, take, orderBy } = query;
    const searchTerm = this.extractSearchTerm(where.OR);
    const baseWhere = { ...where } as Record<string, unknown>;
    delete baseWhere.OR;
    if (baseWhere.customer_role) {
      baseWhere.customer_tier = baseWhere.customer_role;
      delete baseWhere.customer_role;
    }

    const finalWhere: Prisma.CustomerWhereInput = {
      ...baseWhere,
      ...(searchTerm
        ? {
            OR: [
              ...(Array.isArray(where.OR)
                ? (where.OR as Prisma.CustomerWhereInput[])
                : []),
              {
                user: {
                  full_name: {
                    contains: searchTerm,
                    mode: 'insensitive',
                  },
                },
              },
            ],
          }
        : {}),
    };

    const normalizedOrderBy = (Array.isArray(orderBy) ? orderBy : [orderBy])
      .filter((item) => item && Object.keys(item).length > 0)
      .map((item: CustomerListOrderBy) => {
        if ('full_name' in item) {
          return {
            user: {
              full_name: item.full_name,
            },
          };
        }

        return item;
      });

    const prioritizedOrderBy: Prisma.CustomerOrderByWithRelationInput[] = [
      {
        user_id: {
          sort: 'asc',
          nulls: 'last',
        },
      },
      ...normalizedOrderBy,
    ];

    const [data, total] = await Promise.all([
      this.prisma.customer.findMany({
        where: finalWhere,
        skip,
        take,
        orderBy: prioritizedOrderBy,
        include: {
          user: {
            select: customerUserSelect,
          },
        },
      }),
      this.prisma.customer.count({ where: finalWhere }),
    ]);

    return {
      data,
      pagination: this.buildPagination(total, skip, take),
    };
  }

  findDetail(id: string) {
    return this.prisma.customer.findUnique({
      where: { id },
      include: {
        user: {
          select: customerUserSelect,
        },
        orders: {
          include: {
            items: true,
          },
          orderBy: {
            created_at: 'desc',
          },
        },
        addresses: true,
        reviews: true,
      },
    });
  }

  findLoyaltyEligible() {
    return this.prisma.customer.findMany({
      where: {
        user_id: { not: null },
      },
      orderBy: {
        created_at: 'desc',
      },
      include: {
        user: {
          select: customerUserSelect,
        },
      },
    });
  }

  updateLoyaltyEnabled(
    where: Prisma.CustomerWhereInput,
    loyaltyEnabled: boolean,
  ) {
    return this.prisma.customer.updateMany({
      where,
      data: {
        loyalty_enabled: loyaltyEnabled,
      },
    });
  }

  async findOrders(customerId: string, query: CustomerOrdersQuery) {
    const { where, skip, take, orderBy } = query;
    const finalWhere: Prisma.OrderWhereInput = {
      ...(where as Prisma.OrderWhereInput),
      customer_id: customerId,
    };

    const [data, total] = await Promise.all([
      this.prisma.order.findMany({
        where: finalWhere,
        skip,
        take,
        orderBy,
        include: {
          items: true,
        },
      }),
      this.prisma.order.count({ where: finalWhere }),
    ]);

    return {
      data,
      pagination: this.buildPagination(total, skip, take),
    };
  }

  findCustomerConflict(
    customerId: string,
    filters: Prisma.CustomerWhereInput[],
  ) {
    return this.prisma.customer.findFirst({
      where: {
        id: { not: customerId },
        OR: filters,
      },
    });
  }

  findUserConflict(userId: string, filters: Prisma.UserWhereInput[]) {
    return this.prisma.user.findFirst({
      where: {
        id: { not: userId },
        OR: filters,
      },
    });
  }

  updateCustomerAndUser(
    id: string,
    customer: Customer,
    dto: UpdateCustomerDto,
  ) {
    const {
      customer_tier,
      full_name,
      avatar_url,
      email,
      username,
      phone,
      loyalty_enabled,
    } = dto;

    return this.prisma.$transaction(async (tx) => {
      const updatedCustomer = await tx.customer.update({
        where: { id },
        data: {
          ...(email !== undefined ? { email } : {}),
          ...(username !== undefined ? { username } : {}),
          ...(phone !== undefined ? { phone } : {}),
          ...(loyalty_enabled !== undefined ? { loyalty_enabled } : {}),
          ...(customer_tier !== undefined ? { customer_tier } : {}),
        },
      });

      if (customer.user_id) {
        await tx.user.update({
          where: { id: customer.user_id },
          data: {
            ...(email !== undefined ? { email } : {}),
            ...(username !== undefined ? { username } : {}),
            ...(phone !== undefined ? { phone } : {}),
            ...(full_name !== undefined ? { full_name } : {}),
            ...(avatar_url !== undefined ? { avatar_url } : {}),
          },
        });
      }

      return tx.customer.findUnique({
        where: { id: updatedCustomer.id },
        include: {
          user: {
            select: customerUserSelect,
          },
        },
      });
    });
  }

  updateUserPassword(userId: string, hashedPassword: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });
  }

  findByIdWithSelectedUser(id: string) {
    return this.prisma.customer.findUnique({
      where: { id },
      include: {
        user: {
          select: customerUserSelect,
        },
      },
    });
  }

  delete(id: string) {
    return this.prisma.customer.delete({
      where: { id },
    });
  }

  private buildPagination(total: number, skip: number, take: number) {
    return {
      total,
      page: Math.floor(skip / take) + 1,
      limit: take,
      totalPages: Math.ceil(total / take),
    };
  }

  private extractSearchTerm(orFilters: unknown): string | undefined {
    if (!Array.isArray(orFilters)) {
      return undefined;
    }

    for (const filter of orFilters) {
      if (!filter || typeof filter !== 'object') {
        continue;
      }

      const values = Object.values(filter as Record<string, unknown>);
      for (const value of values) {
        if (
          value &&
          typeof value === 'object' &&
          'contains' in (value as Record<string, unknown>) &&
          typeof (value as Record<string, unknown>).contains === 'string'
        ) {
          return (value as Record<string, string>).contains;
        }
      }
    }

    return undefined;
  }
}

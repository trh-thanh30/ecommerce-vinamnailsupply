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
import { CreateOfflineCustomerDto } from '../dto/create-offline-customer.dto';
import { UpdateCustomerDto } from '../dto/update-customer.dto';

type CustomerListItem = Prisma.CustomerGetPayload<{
  include: { user: { select: typeof customerUserSelect } };
}>;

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

  findCustomerByEmailOrPhone(email?: string | null, phone?: string | null) {
    const emailTerm = email?.trim();
    const phoneTerm = phone?.trim();
    const orClauses: Prisma.CustomerWhereInput[] = [];
    if (emailTerm) orClauses.push({ email: emailTerm });
    if (phoneTerm) orClauses.push({ phone: phoneTerm });
    if (orClauses.length === 0) return null;
    return this.prisma.customer.findFirst({
      where: {
        OR: orClauses,
      },
    });
  }

  findUserByEmailOrPhone(email?: string | null, phone?: string | null) {
    const emailTerm = email?.trim();
    const phoneTerm = phone?.trim();
    const orClauses: Prisma.UserWhereInput[] = [];
    if (emailTerm) orClauses.push({ email: emailTerm });
    if (phoneTerm) orClauses.push({ phone: phoneTerm });
    if (orClauses.length === 0) return null;
    return this.prisma.user.findFirst({
      where: {
        OR: orClauses,
      },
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

  createOfflineCustomer(dto: CreateOfflineCustomerDto) {
    const names = dto.full_name.trim().split(/\s+/);
    const firstName = names[0] || dto.full_name.trim();
    const lastName = names.slice(1).join(' ') || '-';
    const hasCompleteAddress = Boolean(
      dto.address?.trim() &&
      dto.city?.trim() &&
      dto.country?.trim() &&
      dto.postcode?.trim(),
    );

    return this.prisma.$transaction(async (tx) => {
      const customer = await tx.customer.create({
        data: {
          email: dto.email || '',
          username: dto.full_name,
          phone: dto.phone || null,
          user_id: null,
          is_guest: false,
          customer_tier: dto.customer_tier ?? customer_tier.MEMBER,
        },
        include: {
          user: {
            select: customerUserSelect,
          },
        },
      });

      if (hasCompleteAddress) {
        await tx.address.create({
          data: {
            customer_id: customer.id,
            email: dto.email || null,
            receiver_name: dto.full_name,
            first_name: firstName,
            last_name: lastName,
            phone: dto.phone || '',
            address_line1: dto.address!.trim(),
            address_line2: dto.address_line2?.trim() || null,
            city: dto.city!.trim(),
            state: dto.state?.trim() || null,
            postal_code: dto.postcode!.trim(),
            country: dto.country!.trim(),
            note: dto.shipping_address?.trim() || null,
            is_default: true,
          },
        });
      }

      return customer;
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

    // Match the displayed name before applying pagination to either counts or rows.
    const placeholderCustomers = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT c.id
      FROM customer c
      LEFT JOIN "user" u ON u.id = c.user_id
      WHERE COALESCE(NULLIF(u.full_name, ''), c.username)
        ~* ${'^[[:space:]]*guest[[:space:]]*$'}
    `;
    const visibleWhere: Prisma.CustomerWhereInput = placeholderCustomers.length
      ? {
          AND: [
            finalWhere,
            { id: { notIn: placeholderCustomers.map(({ id }) => id) } },
          ],
        }
      : finalWhere;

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

    const guestHasProfileInfoWhere: Prisma.CustomerWhereInput = {
      OR: [
        { email: { not: '' } },
        { phone: { not: '' } },
        { username: { not: 'Guest' } },
      ],
    };

    const priorityBuckets: Prisma.CustomerWhereInput[] = [
      {
        AND: [visibleWhere, { user: { is_verified: true } }],
      },
      {
        AND: [
          visibleWhere,
          { user_id: { not: null } },
          { user: { is_verified: false } },
        ],
      },
      {
        AND: [visibleWhere, { user_id: null }, guestHasProfileInfoWhere],
      },
      {
        AND: [
          visibleWhere,
          { user_id: null },
          { NOT: guestHasProfileInfoWhere },
        ],
      },
    ];

    const bucketCounts = await Promise.all(
      priorityBuckets.map((bucketWhere) =>
        this.prisma.customer.count({ where: bucketWhere }),
      ),
    );
    const total = bucketCounts.reduce((sum, count) => sum + count, 0);
    const data: CustomerListItem[] = [];
    let remainingSkip = skip;
    let remainingTake = take;

    for (const [index, bucketWhere] of priorityBuckets.entries()) {
      const bucketCount = bucketCounts[index] ?? 0;

      if (remainingTake <= 0) {
        break;
      }

      if (remainingSkip >= bucketCount) {
        remainingSkip -= bucketCount;
        continue;
      }

      const bucketTake = Math.min(remainingTake, bucketCount - remainingSkip);
      const bucketData = await this.prisma.customer.findMany({
        where: bucketWhere,
        skip: remainingSkip,
        take: bucketTake,
        orderBy: normalizedOrderBy,
        include: {
          user: {
            select: customerUserSelect,
          },
        },
      });

      data.push(...bucketData);
      remainingTake -= bucketData.length;
      remainingSkip = 0;
    }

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
            items: {
              orderBy: { position: 'asc' },
            },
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
          items: {
            orderBy: { position: 'asc' },
          },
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

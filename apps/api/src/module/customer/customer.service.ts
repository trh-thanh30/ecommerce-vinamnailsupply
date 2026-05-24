import { Injectable } from '@nestjs/common';
import {
  Customer,
  Prisma,
  User,
  customer_tier,
  user_role,
} from '@prisma/client';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from 'app/common/response';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { BcryptService } from 'common/helpers/bcrypt.util';
import { ChangeCustomerPasswordDto } from './dto/change-customer-password.dto';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { UpdateCustomerLoyaltyDto } from './dto/update-customer-loyalty.dto';

const customerUserSelect = {
  id: true,
  email: true,
  username: true,
  phone: true,
  full_name: true,
  avatar_url: true,
  is_verified: true,
} satisfies Prisma.UserSelect;

type CustomerWithUser = Prisma.CustomerGetPayload<{ include: { user: true } }>;
type CustomerUniqueField = 'email' | 'username' | 'phone';
type ChangedUniqueField = [CustomerUniqueField, string];
type CustomerListOrderBy =
  | Prisma.CustomerOrderByWithRelationInput
  | { full_name: Prisma.SortOrder };

@Injectable()
export class CustomerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bcryptService: BcryptService,
  ) {}

  async resolveOrCreateCustomer(options: {
    userId?: string;
    guestId?: string;
    email?: string;
    phone?: string;
    username?: string;
  }): Promise<Customer> {
    const { userId, guestId, email, phone, username } = options;

    if (userId) {
      let customer = await this.prisma.customer.findFirst({
        where: { user_id: userId },
      });

      if (customer) return customer;

      if (email || phone) {
        customer = await this.prisma.customer.findFirst({
          where: {
            OR: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])],
            user_id: null,
          },
        });

        if (customer) {
          return this.prisma.customer.update({
            where: { id: customer.id },
            data: {
              user_id: userId,
              is_guest: false,
              last_seen_at: new Date(),
            },
          });
        }
      }

      return this.prisma.customer.create({
        data: {
          user_id: userId,
          email: email || '',
          phone: phone || '',
          username: username || 'User',
          is_guest: false,
          last_seen_at: new Date(),
        },
      });
    }

    if (guestId) {
      return this.resolveOrCreateGuestCustomer(guestId);
    }

    throw new ForbiddenError('Unable to resolve identity');
  }

  findById(id: string): Promise<Customer | null> {
    return this.prisma.customer.findUnique({ where: { id } });
  }

  async findExistingGuestCustomer(guestId: string): Promise<Customer | null> {
    const customer = await this.prisma.customer.findUnique({
      where: { id: guestId },
    });

    if (!customer || customer.user_id) return null;

    return customer;
  }

  async resolveOrCreateGuestCustomer(guestId: string): Promise<Customer> {
    const now = new Date();
    const customer = await this.prisma.customer.findUnique({
      where: { id: guestId },
    });

    if (customer) {
      return this.prisma.customer.update({
        where: { id: guestId },
        data: {
          is_guest: !customer.user_id,
          last_seen_at: now,
        },
      });
    }

    return this.prisma.customer.create({
      data: {
        id: guestId,
        email: '',
        phone: '',
        username: 'Guest',
        is_guest: true,
        last_seen_at: now,
      },
    });
  }

  async create(dto: CreateCustomerDto) {
    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: dto.email },
          { username: dto.username },
          { phone: dto.phone },
        ],
      },
    });

    if (existingUser) {
      throw new ConflictError('Email, username, or phone already exists');
    }

    const hashedPassword = await this.bcryptService.hashPassword(dto.password);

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

  async findAll(
    query: {
      where: Record<string, unknown>;
      skip: number;
      take: number;
      orderBy:
        | Record<string, 'asc' | 'desc'>
        | Record<string, 'asc' | 'desc'>[];
    },
    currentUser: User,
  ) {
    this.ensureAdminAccess(currentUser);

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
      pagination: {
        total,
        page: Math.floor(skip / take) + 1,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  async findOne(id: string, currentUser: User) {
    this.ensureAdminAccess(currentUser);

    const customer = await this.prisma.customer.findUnique({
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

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    return customer;
  }

  async findLoyaltyEligible(currentUser: User) {
    this.ensureAdminAccess(currentUser);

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

  async updateLoyaltyEnabled(dto: UpdateCustomerLoyaltyDto, currentUser: User) {
    this.ensureAdminAccess(currentUser);

    const where: Prisma.CustomerWhereInput = {
      user_id: { not: null },
      ...(dto.all
        ? {}
        : {
            id: {
              in: dto.customer_ids ?? [],
            },
          }),
    };

    if (!dto.all && (!dto.customer_ids || dto.customer_ids.length === 0)) {
      throw new BadRequestError('At least one customer is required');
    }

    await this.prisma.customer.updateMany({
      where,
      data: {
        loyalty_enabled: dto.loyalty_enabled,
      },
    });

    return this.findLoyaltyEligible(currentUser);
  }

  async findOrders(
    id: string,
    query: {
      where: Record<string, unknown>;
      skip: number;
      take: number;
      orderBy: Record<string, 'asc' | 'desc'>;
    },
    currentUser: User,
  ) {
    this.ensureAdminAccess(currentUser);
    await this.getCustomerOrThrow(id);

    const { where, skip, take, orderBy } = query;
    const finalWhere: Prisma.OrderWhereInput = {
      ...(where as Prisma.OrderWhereInput),
      customer_id: id,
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
      pagination: {
        total,
        page: Math.floor(skip / take) + 1,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  async update(id: string, dto: UpdateCustomerDto, currentUser: User) {
    this.ensureAdminAccess(currentUser);

    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        user: true,
      },
    });

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    await this.ensureUniqueFields(dto, customer);
    if (dto.loyalty_enabled && !customer.user_id) {
      throw new BadRequestError(
        'Loyalty points can only be enabled for registered customers',
      );
    }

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

  async changePassword(
    id: string,
    dto: ChangeCustomerPasswordDto,
    currentUser: User,
  ) {
    this.ensureAdminAccess(currentUser);

    const customer = await this.prisma.customer.findUnique({
      where: { id },
    });

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    if (!customer.user_id) {
      throw new ConflictError(
        'Guest customer does not have an account password',
      );
    }

    const hashedPassword = await this.bcryptService.hashPassword(dto.password);

    await this.prisma.user.update({
      where: { id: customer.user_id },
      data: { password: hashedPassword },
    });

    return this.prisma.customer.findUnique({
      where: { id },
      include: {
        user: {
          select: customerUserSelect,
        },
      },
    });
  }

  async remove(id: string, currentUser: User) {
    this.ensureAdminAccess(currentUser);

    const customer = await this.getCustomerOrThrow(id);

    return this.prisma.customer.delete({
      where: { id: customer.id },
    });
  }

  private async ensureUniqueFields(
    dto: UpdateCustomerDto,
    customer: CustomerWithUser,
  ) {
    const changedUniqueFields = this.getChangedUniqueFields(dto, customer);

    if (changedUniqueFields.length === 0) {
      return;
    }

    const uniqueFieldFilters = changedUniqueFields.map(([field, value]) => ({
      [field]: value,
    }));

    const existingCustomer = await this.prisma.customer.findFirst({
      where: {
        id: { not: customer.id },
        OR: uniqueFieldFilters,
      },
    });

    if (existingCustomer) {
      throw new ConflictError('Email, username, or phone already exists');
    }

    if (!customer.user_id) {
      return;
    }

    const existingUser = await this.prisma.user.findFirst({
      where: {
        id: { not: customer.user_id },
        OR: uniqueFieldFilters,
      },
    });

    if (existingUser) {
      throw new ConflictError('Email, username, or phone already exists');
    }
  }

  private getChangedUniqueFields(
    dto: UpdateCustomerDto,
    customer: CustomerWithUser,
  ): ChangedUniqueField[] {
    const uniqueFields: CustomerUniqueField[] = ['email', 'username', 'phone'];

    return uniqueFields.flatMap((field) => {
      const value = dto[field];

      if (
        !value ||
        value === customer[field] ||
        value === customer.user?.[field]
      ) {
        return [];
      }

      return [[field, value]];
    });
  }

  private async getCustomerOrThrow(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
    });

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    return customer;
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

  private ensureAdminAccess(currentUser: User) {
    if (
      currentUser.role !== user_role.ADMIN &&
      currentUser.role !== user_role.STAFF
    ) {
      throw new ForbiddenError(
        'You do not have permission to access this resource.',
      );
    }
  }
}

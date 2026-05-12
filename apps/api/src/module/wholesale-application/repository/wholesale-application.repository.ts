import { Injectable } from '@nestjs/common';
import {
  Prisma,
  user_role,
  user_status,
  type wholesale_application_status,
} from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { WholesaleApplicationSortField } from '../dto/list-wholesale-applications.dto';

type DbClient = Prisma.TransactionClient | PrismaService;

@Injectable()
export class WholesaleApplicationRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  create(
    data: Prisma.WholesaleApplicationUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.wholesaleApplication.create({
      data,
      include: this.detailInclude(),
    });
  }

  findPendingByEmail(email: string) {
    return this.prisma.wholesaleApplication.findFirst({
      where: {
        email,
        status: 'PENDING',
      },
    });
  }

  findById(id: string, client: DbClient = this.prisma) {
    return client.wholesaleApplication.findUnique({
      where: { id },
      include: this.detailInclude(),
    });
  }

  update(
    id: string,
    data: Prisma.WholesaleApplicationUncheckedUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.wholesaleApplication.update({
      where: { id },
      data,
      include: this.detailInclude(),
    });
  }

  list(params: {
    skip: number;
    take: number;
    filters?: {
      q?: string;
      status?: wholesale_application_status;
      customer_id?: string;
      sort_by?: WholesaleApplicationSortField;
      sort?: 'asc' | 'desc';
    };
  }) {
    const { skip, take, filters } = params;
    const q = filters?.q?.trim();
    const where: Prisma.WholesaleApplicationWhereInput = {
      ...(filters?.status ? { status: filters.status } : {}),
      ...(filters?.customer_id ? { customer_id: filters.customer_id } : {}),
      ...(q
        ? {
            OR: [
              { full_name: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } },
              { phone: { contains: q, mode: 'insensitive' } },
              { postcode: { contains: q, mode: 'insensitive' } },
              { address: { contains: q, mode: 'insensitive' } },
              { business_name: { contains: q, mode: 'insensitive' } },
              { message: { contains: q, mode: 'insensitive' } },
              { admin_note: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const orderBy: Prisma.WholesaleApplicationOrderByWithRelationInput = {
      [filters?.sort_by ?? 'created_at']: filters?.sort ?? 'desc',
    };

    return Promise.all([
      this.prisma.wholesaleApplication.findMany({
        where,
        include: this.listInclude(),
        orderBy,
        skip,
        take,
      }),
      this.prisma.wholesaleApplication.count({ where }),
    ]);
  }

  findActiveAdminEmails() {
    return this.prisma.user.findMany({
      where: {
        role: user_role.ADMIN,
        status: user_status.ACTIVE,
      },
      select: {
        id: true,
        email: true,
        username: true,
        full_name: true,
      },
    });
  }

  private listInclude() {
    return {
      customer: {
        select: {
          id: true,
          email: true,
          username: true,
          phone: true,
          customer_tier: true,
          user_id: true,
          user: {
            select: {
              is_verified: true,
            },
          },
        },
      },
      reviewed_by: {
        select: {
          id: true,
          email: true,
          username: true,
          full_name: true,
        },
      },
    } satisfies Prisma.WholesaleApplicationInclude;
  }

  private detailInclude() {
    return this.listInclude();
  }
}

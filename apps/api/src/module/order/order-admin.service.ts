import { Injectable, NotFoundException } from '@nestjs/common';
import { order_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

@Injectable()
export class OrderAdminService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: {
    where: Record<string, unknown>;
    skip: number;
    take: number;
    orderBy: Record<string, 'asc' | 'desc'>;
  }) {
    const { where, skip, take, orderBy } = query;

    const [data, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        take,
        skip,
        orderBy,
        include: {
          items: true,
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

  async findOne(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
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
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  async updateStatus(id: string, status: order_status) {
    const order = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return this.prisma.order.update({
      where: { id },
      data: { status },
    });
  }
}

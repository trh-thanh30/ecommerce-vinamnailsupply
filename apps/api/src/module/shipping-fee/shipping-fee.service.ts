import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, ShippingFee } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import {
  CreateShippingFeeDto,
  UpdateShippingFeeDto,
} from './dto/shipping-fee.dto';

@Injectable()
export class ShippingFeeService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateShippingFeeDto) {
    return await this.prisma.shippingFee.create({
      data: dto,
    });
  }

  async findAll() {
    return await this.prisma.shippingFee.findMany({
      orderBy: { created_at: 'desc' },
    });
  }

  async findOne(id: string) {
    const fee = await this.prisma.shippingFee.findUnique({
      where: { id },
    });
    if (!fee) throw new NotFoundException('Shipping fee record not found');
    return fee;
  }

  async update(id: string, dto: UpdateShippingFeeDto) {
    await this.findOne(id);
    return await this.prisma.shippingFee.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return await this.prisma.shippingFee.delete({
      where: { id },
    });
  }

  async calculateFee(
    params: {
      country?: string;
      area?: string;
      distance?: number;
      orderValue?: number;
    },
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx || this.prisma;
    const { country = 'Vietnam', area, distance, orderValue = 0 } = params;

    // 1. Try to find area-based fee
    let feeRecord: ShippingFee | null = null;
    if (area) {
      feeRecord = await client.shippingFee.findFirst({
        where: {
          country,
          area: { equals: area, mode: 'insensitive' },
        },
      });
    }

    // 2. If not found, try distance-based
    if (!feeRecord && distance !== undefined) {
      feeRecord = await client.shippingFee.findFirst({
        where: {
          country,
          area: null,
          min_distance: { lte: distance },
          max_distance: { gte: distance },
        },
      });
    }

    // 3. Fallback to default country-wide fee if still not found
    if (!feeRecord) {
      feeRecord = await client.shippingFee.findFirst({
        where: { country, area: null, min_distance: null, max_distance: null },
      });
    }

    if (!feeRecord) {
      // Return a default base fee if no records found at all
      return 0;
    }

    // Check for free shipping above order value
    if (feeRecord.free_above && orderValue >= Number(feeRecord.free_above)) {
      return 0;
    }

    let totalFee = Number(feeRecord.base_fee);
    if (feeRecord.per_km_fee && distance) {
      totalFee += Number(feeRecord.per_km_fee) * distance;
    }

    return totalFee;
  }
}

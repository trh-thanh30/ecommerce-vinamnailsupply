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
      postalCode?: string;
      distance?: number;
      orderValue?: number;
    },
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx || this.prisma;
    const { distance, orderValue = 0 } = params;
    const feeRecord = await this.findApplicableFeeRecord(params, client);

    if (!feeRecord) {
      // Return a default base fee if no records found at all
      return 0;
    }

    // Check for free shipping above order value
    const freeAbove = feeRecord.free_above
      ? Number(feeRecord.free_above)
      : null;
    if (freeAbove !== null && freeAbove > 0 && orderValue >= freeAbove) {
      return 0;
    }

    let totalFee = Number(feeRecord.base_fee);
    if (feeRecord.per_km_fee && distance) {
      totalFee += Number(feeRecord.per_km_fee) * distance;
    }

    return totalFee;
  }

  async getCodAvailability(
    params: {
      country?: string;
      area?: string;
      postalCode?: string;
      distance?: number;
      orderValue?: number;
    },
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx || this.prisma;
    const orderValue = params.orderValue ?? 0;
    const feeRecord = await this.findApplicableFeeRecord(params, client);

    if (!feeRecord) {
      return {
        available: false,
        reason: 'Cash on Delivery is not available for this delivery area.',
      };
    }

    if (!feeRecord.cod_enabled) {
      return {
        available: false,
        reason: 'Cash on Delivery is not available for this delivery area.',
      };
    }

    const minOrderValue = this.positiveDecimalOrNull(
      feeRecord.cod_min_order_value,
    );
    const maxOrderValue = this.positiveDecimalOrNull(
      feeRecord.cod_max_order_value,
    );

    if (minOrderValue !== null && orderValue < minOrderValue) {
      return {
        available: false,
        reason: `Cash on Delivery is available for orders from £${minOrderValue.toFixed(2)}.`,
        minOrderValue,
        maxOrderValue,
      };
    }

    if (maxOrderValue !== null && orderValue > maxOrderValue) {
      return {
        available: false,
        reason: `Cash on Delivery is available for orders up to £${maxOrderValue.toFixed(2)}.`,
        minOrderValue,
        maxOrderValue,
      };
    }

    return {
      available: true,
      reason: null,
      minOrderValue,
      maxOrderValue,
    };
  }

  private async findApplicableFeeRecord(
    params: {
      country?: string;
      area?: string;
      postalCode?: string;
      distance?: number;
    },
    client: Prisma.TransactionClient | PrismaService,
  ): Promise<ShippingFee | null> {
    const { area, distance } = params;
    const country = this.normalizeCountry(params.country);
    const areaCandidates = this.getAreaCandidates(area, params.postalCode);

    // 1. Try to find area-based fee
    for (const candidate of areaCandidates) {
      const areaFee = await client.shippingFee.findFirst({
        where: {
          country,
          area: { equals: candidate, mode: 'insensitive' },
        },
      });

      if (areaFee) {
        return areaFee;
      }
    }

    for (const candidate of areaCandidates) {
      const areaFee = await client.shippingFee.findFirst({
        where: {
          country,
          area: { contains: candidate, mode: 'insensitive' },
        },
      });

      if (areaFee) {
        return areaFee;
      }
    }

    // 2. If not found, try distance-based
    if (distance !== undefined) {
      const distanceFee = await client.shippingFee.findFirst({
        where: {
          country,
          area: null,
          min_distance: { lte: distance },
          max_distance: { gte: distance },
        },
      });

      if (distanceFee) {
        return distanceFee;
      }
    }

    // 3. Fallback to default country-wide fee if still not found
    return client.shippingFee.findFirst({
      where: { country, area: null, min_distance: null, max_distance: null },
    });
  }

  private normalizeCountry(country?: string) {
    if (!country) {
      return country;
    }

    return country.toUpperCase() === 'GB' ? 'UK' : country;
  }

  private getAreaCandidates(area?: string, postalCode?: string) {
    const candidates = [
      area,
      postalCode,
      postalCode ? this.getOutwardPostcode(postalCode) : undefined,
    ]
      .map((value) => value?.trim())
      .filter((value): value is string => Boolean(value));

    return [...new Set(candidates)];
  }

  private getOutwardPostcode(postalCode: string) {
    return postalCode.trim().split(/\s+/)[0];
  }

  private positiveDecimalOrNull(value: Prisma.Decimal | null) {
    if (!value) {
      return null;
    }

    const numericValue = Number(value);
    return numericValue > 0 ? numericValue : null;
  }
}

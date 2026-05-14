import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import {
  CreateShippingSettingDto,
  UpdateShippingSettingDto,
} from '../dto/shipping-setting.dto';

type DbClient = Prisma.TransactionClient | PrismaService;

@Injectable()
export class ShippingSettingRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  list(client: DbClient = this.prisma) {
    return client.shippingSetting.findMany({
      orderBy: [
        { is_default: 'desc' },
        { updated_at: 'desc' },
        { created_at: 'desc' },
      ],
    });
  }

  findDefault(client: DbClient = this.prisma) {
    return client.shippingSetting.findFirst({
      where: { is_default: true },
      orderBy: { updated_at: 'desc' },
    });
  }

  findFirst(client: DbClient = this.prisma) {
    return client.shippingSetting.findFirst({
      orderBy: [{ updated_at: 'desc' }, { created_at: 'desc' }],
    });
  }

  async findById(id: string, client: DbClient = this.prisma) {
    const setting = await client.shippingSetting.findUnique({ where: { id } });
    if (!setting) throw new NotFoundException('Shipping setting not found');
    return setting;
  }

  count(client: DbClient = this.prisma) {
    return client.shippingSetting.count();
  }

  create(dto: CreateShippingSettingDto, client: DbClient = this.prisma) {
    return client.shippingSetting.create({
      data: {
        name: dto.name.trim(),
        free_shipping_enabled: dto.free_shipping_enabled ?? true,
        free_shipping_min_order_value: dto.free_shipping_min_order_value ?? 50,
        is_default: dto.is_default ?? false,
      },
    });
  }

  update(
    id: string,
    dto: UpdateShippingSettingDto,
    client: DbClient = this.prisma,
  ) {
    return client.shippingSetting.update({
      where: { id },
      data: {
        name: dto.name?.trim(),
        free_shipping_enabled: dto.free_shipping_enabled,
        free_shipping_min_order_value: dto.free_shipping_min_order_value,
        is_default: dto.is_default,
      },
    });
  }

  unsetDefaults(client: DbClient = this.prisma) {
    return client.shippingSetting.updateMany({
      where: { is_default: true },
      data: { is_default: false },
    });
  }

  setDefault(id: string, client: DbClient = this.prisma) {
    return client.shippingSetting.update({
      where: { id },
      data: { is_default: true },
    });
  }

  remove(id: string, client: DbClient = this.prisma) {
    return client.shippingSetting.delete({ where: { id } });
  }
}

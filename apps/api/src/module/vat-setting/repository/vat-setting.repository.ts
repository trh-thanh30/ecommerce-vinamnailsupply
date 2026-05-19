import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

type DbClient = Prisma.TransactionClient | PrismaService;

export type VatSettingUpdateData = Partial<{
  vat_enabled: boolean;
  vat_rate: Prisma.Decimal;
  vat_label: string;
  vat_included_label: string;
}>;

@Injectable()
export class VatSettingRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getSetting(client: DbClient = this.prisma) {
    const setting = await client.vatSetting.findUnique({
      where: { id: 'default' },
    });
    if (setting) {
      return setting;
    }
    return client.vatSetting.create({
      data: {
        id: 'default',
        vat_enabled: true,
        vat_rate: 20,
        vat_label: 'VAT',
        vat_included_label: 'VAT included',
      },
    });
  }

  async updateSetting(
    data: VatSettingUpdateData,
    client: DbClient = this.prisma,
  ) {
    // ensure it exists
    await this.getSetting(client);

    return client.vatSetting.update({
      where: { id: 'default' },
      data,
    });
  }
}

import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

type DbClient = Prisma.TransactionClient | PrismaService;

@Injectable()
export class TaxCategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.TaxCategoryCreateInput, client: DbClient = this.prisma) {
    return client.taxCategory.create({ data });
  }

  listActive(client: DbClient = this.prisma) {
    return client.taxCategory.findMany({
      where: { is_active: true },
      orderBy: [{ is_default: 'desc' }, { rate: 'desc' }, { name: 'asc' }],
    });
  }

  findDefaultActive(client: DbClient = this.prisma) {
    return client.taxCategory.findFirst({
      where: { is_active: true, is_default: true },
      orderBy: { updated_at: 'desc' },
    });
  }

  findFirstActive(client: DbClient = this.prisma) {
    return client.taxCategory.findFirst({
      where: { is_active: true },
      orderBy: [{ rate: 'desc' }, { name: 'asc' }],
    });
  }

  findActiveById(id: string, client: DbClient = this.prisma) {
    return client.taxCategory.findFirst({
      where: { id, is_active: true },
    });
  }

  findByCode(code: string, client: DbClient = this.prisma) {
    return client.taxCategory.findUnique({ where: { code } });
  }

  async clearDefault(client: DbClient = this.prisma) {
    await client.taxCategory.updateMany({
      where: { is_default: true },
      data: { is_default: false },
    });
  }

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }
}

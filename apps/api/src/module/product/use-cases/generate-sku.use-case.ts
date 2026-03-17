import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

export interface IGenerateSkuUseCase {
  generateSkuBatch(count: number): Promise<string[]>;
  generateSku(): Promise<string>;
  generateSkuBatchWithTransaction(
    tx: Prisma.TransactionClient,
    count: number,
  ): Promise<string[]>;
  generateSkuWithTransaction(tx: Prisma.TransactionClient): Promise<string>;
}

@Injectable()
export class GenerateProductSkuUseCase implements IGenerateSkuUseCase {
  private prefix = 'SKU';
  private padLength = 6;

  constructor(private readonly prisma: PrismaService) {}

  private extractMaxSequence(skus: string[]): number {
    let maxNumber = 0;
    for (const sku of skus) {
      if (!sku) continue;
      const numPart = parseInt(sku.slice(this.prefix.length), 10);
      if (!isNaN(numPart) && numPart > maxNumber) {
        maxNumber = numPart;
      }
    }
    return maxNumber;
  }

  /**
   * Generate multiple unique SKUs for a batch of products
   * EX: SP00001, SP00002
   */
  async generateSkuBatch(count: number): Promise<string[]> {
    const [products, variants] = await Promise.all([
      this.prisma.product.findMany({
        where: { sku: { startsWith: this.prefix } },
        select: { sku: true },
      }),
      this.prisma.productVariant.findMany({
        where: { sku: { startsWith: this.prefix } },
        select: { sku: true },
      }),
    ]);

    const allSkus = [
      ...products.map((p) => p.sku).filter((s): s is string => s !== null),
      ...variants.map((v) => v.sku),
    ];

    const maxNumber = this.extractMaxSequence(allSkus);
    const startNumber = maxNumber + 1;

    const skus: string[] = [];
    for (let i = 0; i < count; i++) {
      const sku = `${this.prefix}${(startNumber + i)
        .toString()
        .padStart(this.padLength, '0')}`;
      skus.push(sku);
    }

    return skus;
  }

  /**
   * Generate a single unique SKU
   */
  async generateSku(): Promise<string> {
    const skus = await this.generateSkuBatch(1);
    return skus[0];
  }

  /**
   * Generate SKUs within a Prisma transaction (for batch inserts)
   */
  async generateSkuBatchWithTransaction(
    tx: Prisma.TransactionClient,
    count: number,
  ): Promise<string[]> {
    const [products, variants] = await Promise.all([
      tx.product.findMany({
        where: { sku: { startsWith: this.prefix } },
        select: { sku: true },
      }),
      tx.productVariant.findMany({
        where: { sku: { startsWith: this.prefix } },
        select: { sku: true },
      }),
    ]);

    const allSkus = [
      ...products.map((p) => p.sku).filter((s): s is string => s !== null),
      ...variants.map((v) => v.sku),
    ];

    const maxNumber = this.extractMaxSequence(allSkus);
    const startNumber = maxNumber + 1;

    const skus: string[] = [];
    for (let i = 0; i < count; i++) {
      const sku = `${this.prefix}${(startNumber + i)
        .toString()
        .padStart(this.padLength, '0')}`;
      skus.push(sku);
    }

    return skus;
  }

  /**
   * Generate a single SKU within a transaction
   */
  async generateSkuWithTransaction(
    tx: Prisma.TransactionClient,
  ): Promise<string> {
    const skus = await this.generateSkuBatchWithTransaction(tx, 1);
    return skus[0];
  }
}

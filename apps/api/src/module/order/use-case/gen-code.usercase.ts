import { Injectable } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';

export interface IGenerateCodeUseCase {
  generateOrderCodeBatch(count: number): Promise<string[]>;
  generateOrderCode(): Promise<string>;
}
@Injectable()
export class GenerateOrderCodeUseCase implements IGenerateCodeUseCase {
  private prefix = 'ORD';
  private padLength = 6;
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generate multiple unique order codes for a batch of orders
   * EX: DH00001, DH00002
   * @param {string} storeId - The ID of the store
   * @param {number} count - The number of order codes to generate
   * @returns {Promise<string[]>} - An array of unique order codes
   */

  async generateOrderCodeBatch(count: number): Promise<string[]> {
    const lastOrderCode = await this.prisma.order.findFirst({
      where: {
        order_code: {
          startsWith: this.prefix,
        },
      },
      orderBy: {
        order_code: 'desc',
      },
    });
    const startNum =
      lastOrderCode && lastOrderCode.order_code
        ? parseInt(lastOrderCode.order_code.slice(this.prefix.length)) + 1
        : 1;
    const codes: string[] = [];
    for (let i = 0; i < count; i++) {
      const code = `${this.prefix}${(startNum + i)
        .toString()
        .padStart(this.padLength, '0')}`;
      codes.push(code);
    }
    return codes;
  }

  /**
   * Generate a single unique order code
   * EX: DH00001
   */

  async generateOrderCode(): Promise<string> {
    const codes = await this.generateOrderCodeBatch(1);
    return codes[0];
  }
}

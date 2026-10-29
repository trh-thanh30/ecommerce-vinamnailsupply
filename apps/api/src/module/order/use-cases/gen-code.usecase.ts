import type { Prisma } from '@prisma/client';
import { Injectable } from '@nestjs/common';
import { OrderRepository } from '../repositories/order.repository';
import type { OrderCodePrefix } from '../utils/order-code-prefix';

export interface IGenerateCodeUseCase {
  generateOrderCodeBatch(
    prefix: OrderCodePrefix,
    count: number,
    tx: Prisma.TransactionClient,
  ): Promise<string[]>;
  generateOrderCode(
    prefix: OrderCodePrefix,
    tx: Prisma.TransactionClient,
  ): Promise<string>;
}
@Injectable()
export class GenerateOrderCodeUseCase implements IGenerateCodeUseCase {
  private readonly padLength = 6;

  constructor(private readonly orderRepository: OrderRepository) {}

  /** Allocate the smallest available canonical numbers for one prefix. */
  async generateOrderCodeBatch(
    prefix: OrderCodePrefix,
    count: number,
    tx: Prisma.TransactionClient,
  ): Promise<string[]> {
    if (!Number.isInteger(count) || count <= 0) {
      throw new RangeError('Order code batch size must be a positive integer');
    }

    await this.orderRepository.acquireOrderCodeAllocationLock(tx);
    const numbers =
      await this.orderRepository.findSmallestAvailableOrderNumbers(
        prefix,
        count,
        tx,
      );

    if (numbers.length !== count) {
      throw new Error('Unable to allocate the requested order codes');
    }

    return numbers.map((number) => {
      if (!Number.isSafeInteger(number) || number <= 0) {
        throw new Error('Allocated order code is outside the supported range');
      }

      return `${prefix}${number.toString().padStart(this.padLength, '0')}`;
    });
  }

  /** Allocate one canonical order code, for example ORD000001 or VNT000001. */
  async generateOrderCode(
    prefix: OrderCodePrefix,
    tx: Prisma.TransactionClient,
  ): Promise<string> {
    const codes = await this.generateOrderCodeBatch(prefix, 1, tx);
    return codes[0];
  }
}

import { Injectable } from '@nestjs/common';
import { OrderRefundRepository } from '../repositories/order-refund.repository';

export interface IGenerateOrderRefundUseCase {
  generateOrderRefundCodeBatch(count: number): Promise<string[]>;
  generateOrderRefundCode(): Promise<string>;
}

@Injectable()
export class GenerateOrderRefundUseCase implements IGenerateOrderRefundUseCase {
  private readonly prefix = 'ORF';
  private readonly padLength = 6;

  constructor(private readonly orderRefundRepository: OrderRefundRepository) {}

  async generateOrderRefundCodeBatch(count: number): Promise<string[]> {
    const lastOrderRefundCode =
      await this.orderRefundRepository.findLastOrderRefundCode(this.prefix);
    const startNum = lastOrderRefundCode?.order_refund_code
      ? parseInt(
          lastOrderRefundCode.order_refund_code.slice(this.prefix.length),
          10,
        ) + 1
      : 1;

    const codes: string[] = [];
    for (let i = 0; i < count; i++) {
      codes.push(
        `${this.prefix}${(startNum + i).toString().padStart(this.padLength, '0')}`,
      );
    }

    return codes;
  }

  async generateOrderRefundCode(): Promise<string> {
    const codes = await this.generateOrderRefundCodeBatch(1);
    return codes[0];
  }
}

import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { GetCartUseCase } from './get-cart.use-case';

@Injectable()
export class GetCartWithTotalsUseCase {
  constructor(private readonly getCartUseCase: GetCartUseCase) {}

  async execute(customerId: string, tx?: Prisma.TransactionClient) {
    const cart = await this.getCartUseCase.execute(customerId, tx);
    const subtotal = cart.summary.subtotal;

    return {
      cart,
      subtotal,
      discountAmount: cart.summary.discount_amount,
      total: cart.summary.total,
    };
  }
}

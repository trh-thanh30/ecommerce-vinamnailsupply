import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { calculateCartSubtotal } from './cart-business-rules';
import { GetCartUseCase } from './get-cart.use-case';

@Injectable()
export class GetCartWithTotalsUseCase {
  constructor(private readonly getCartUseCase: GetCartUseCase) {}

  async execute(customerId: string, tx?: Prisma.TransactionClient) {
    const cart = await this.getCartUseCase.execute(customerId, tx);
    const customerTier = await this.getCartUseCase.getCustomerTier(
      customerId,
      tx,
    );
    const subtotal = calculateCartSubtotal(cart.items, customerTier);

    return { cart, subtotal };
  }
}

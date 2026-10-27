import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CartRepository } from '../repositories/cart.repository';
import { GetCartUseCase } from './get-cart.use-case';

@Injectable()
export class ClearCartUseCase {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly getCartUseCase: GetCartUseCase,
  ) {}

  async execute(customerId: string, tx?: Prisma.TransactionClient) {
    const cart = await this.getCartUseCase.execute(customerId, tx);
    return this.cartRepository.deleteCartItemsByCartId(
      cart.id,
      this.cartRepository.client(tx),
    );
  }
}

import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { CartRepository } from '../repositories/cart.repository';
import { GetCartUseCase } from './get-cart.use-case';

@Injectable()
export class RemoveCartItemUseCase {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly getCartUseCase: GetCartUseCase,
  ) {}

  async execute(itemId: string, customerId: string) {
    const cart = await this.getCartUseCase.execute(customerId);
    const item = await this.cartRepository.findCartItemRecord(itemId, cart.id);

    if (!item) throw new NotFoundError('Cart item not found');

    return this.cartRepository.deleteCartItem(itemId);
  }
}

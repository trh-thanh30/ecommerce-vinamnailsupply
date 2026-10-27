import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { UpdateCartItemDto } from '../dto/cart.dto';
import { CartRepository } from '../repositories/cart.repository';
import { assertAvailableQuantity } from './cart-business-rules';
import { GetCartUseCase } from './get-cart.use-case';

@Injectable()
export class UpdateCartItemUseCase {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly getCartUseCase: GetCartUseCase,
  ) {}

  async execute(itemId: string, dto: UpdateCartItemDto, customerId: string) {
    const cart = await this.getCartUseCase.execute(customerId);
    const item = await this.cartRepository.findCartItemById(itemId, cart.id);

    if (!item) throw new NotFoundError('Cart item not found');

    assertAvailableQuantity(item.variant ?? item.product, dto.quantity);

    return this.cartRepository.updateCartItem(itemId, {
      quantity: dto.quantity,
    });
  }
}

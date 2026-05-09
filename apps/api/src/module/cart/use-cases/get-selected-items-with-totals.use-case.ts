import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import {
  assertAvailableQuantity,
  calculateCartSubtotal,
} from './cart-business-rules';
import { GetCartUseCase } from './get-cart.use-case';

@Injectable()
export class GetSelectedItemsWithTotalsUseCase {
  constructor(private readonly getCartUseCase: GetCartUseCase) {}

  async execute(
    customerId: string,
    selectedItemIds: string[],
    tx?: Prisma.TransactionClient,
  ) {
    const cart = await this.getCartUseCase.execute(customerId, tx);
    const customerTier = await this.getCartUseCase.getCustomerTier(
      customerId,
      tx,
    );

    if (!cart.items.length) {
      throw new NotFoundError('Cart is empty');
    }

    const cartItemIds = new Set(cart.items.map((item) => item.id));
    const invalidIds = selectedItemIds.filter((id) => !cartItemIds.has(id));

    if (invalidIds.length > 0) {
      throw new BadRequestError(`Cart is not valid: ${invalidIds.join(', ')}`);
    }

    const selectedItems = cart.items.filter((item) =>
      selectedItemIds.includes(item.id),
    );

    if (!selectedItems.length) {
      throw new NotFoundError('No items selected');
    }

    for (const item of selectedItems) {
      assertAvailableQuantity(item.variant ?? item.product, item.quantity);
    }

    const subtotal = calculateCartSubtotal(selectedItems, customerTier);

    return { cart, selectedItems, subtotal };
  }
}

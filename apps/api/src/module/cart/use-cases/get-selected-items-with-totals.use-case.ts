import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { assertAvailableQuantity } from './cart-business-rules';
import { CartPromotionService } from './cart-promotion.service';
import { GetCartUseCase } from './get-cart.use-case';

@Injectable()
export class GetSelectedItemsWithTotalsUseCase {
  constructor(
    private readonly getCartUseCase: GetCartUseCase,
    private readonly cartPromotionService: CartPromotionService,
  ) {}

  async execute(
    customerId: string,
    selectedItemIds: string[],
    tx?: Prisma.TransactionClient,
  ) {
    const cart = await this.getCartUseCase.execute(customerId, tx);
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

    const customerTier = await this.getCartUseCase.getCustomerTier(
      customerId,
      tx,
    );
    const selectedCart =
      await this.cartPromotionService.applyProductQuantityDiscounts(
        {
          ...cart,
          items: selectedItems,
        },
        customerTier,
        customerId,
      );

    const subtotal = selectedCart.items.reduce(
      (sum, item) => sum + (item.line_subtotal ?? 0),
      0,
    );
    const discountAmount = selectedCart.items.reduce(
      (sum, item) => sum + (item.line_discount_amount ?? 0),
      0,
    );

    return {
      cart,
      selectedItems: selectedCart.items,
      subtotal,
      discountAmount,
      total: Math.max(0, subtotal - discountAmount),
    };
  }
}

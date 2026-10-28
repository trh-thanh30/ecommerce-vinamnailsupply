import { Injectable } from '@nestjs/common';
import { CartRepository } from '../repositories/cart.repository';
import { assertAvailableQuantity } from './cart-business-rules';
import { GetCartUseCase } from './get-cart.use-case';

@Injectable()
export class MergeCartUseCase {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly getCartUseCase: GetCartUseCase,
  ) {}

  async execute(guestCustomerId: string, userCustomerId: string) {
    if (!guestCustomerId || guestCustomerId === userCustomerId) return;

    const guestCart =
      await this.cartRepository.findCartByCustomerId(guestCustomerId);
    if (!guestCart) return;

    const userCart = await this.getCartUseCase.execute(userCustomerId);

    if (guestCart.items.length) {
      for (const guestItem of guestCart.items) {
        const existingUserItem = userCart.items.find(
          (userItem) =>
            userItem.product_id === guestItem.product_id &&
            userItem.variant_id === guestItem.variant_id,
        );
        const requestedQuantity =
          (existingUserItem?.quantity ?? 0) + guestItem.quantity;

        assertAvailableQuantity(
          guestItem.variant ?? guestItem.product,
          requestedQuantity,
        );

        if (existingUserItem) {
          await this.cartRepository.updateCartItemQuantity(
            existingUserItem.id,
            requestedQuantity,
          );
          await this.cartRepository.deleteCartItem(guestItem.id);
        } else {
          await this.cartRepository.updateCartItem(guestItem.id, {
            cart_id: userCart.id,
          });
        }
      }
    }

    await Promise.all([
      this.cartRepository.updateOrdersCustomer(guestCustomerId, userCustomerId),
      this.cartRepository.updateAddressesCustomer(
        guestCustomerId,
        userCustomerId,
      ),
      this.cartRepository.updateCouponUsagesCustomer(
        guestCustomerId,
        userCustomerId,
      ),
    ]);
  }
}

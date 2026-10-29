import { Injectable } from '@nestjs/common';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { AddCartItemDto } from '../dto/cart.dto';
import { CartRepository } from '../repositories/cart.repository';
import { assertAvailableQuantity } from './cart-business-rules';
import { GetCartUseCase } from './get-cart.use-case';

@Injectable()
export class AddCartItemUseCase {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly getCartUseCase: GetCartUseCase,
  ) {}

  async execute(dto: AddCartItemDto, customerId: string) {
    const cart = await this.getCartUseCase.execute(customerId);

    if (!cart?.id) {
      throw new NotFoundError('Cart is not found');
    }

    const product = await this.cartRepository.findProductForCart(
      dto.product_id,
    );

    if (!product) throw new NotFoundError('Product not found');

    const hasVariants = product.variants?.length > 0;
    let variantId: string | null = null;
    let selectedVariant: (typeof product.variants)[number] | null = null;

    if (hasVariants) {
      if (!dto.variant_id) {
        throw new BadRequestError(
          'Product has variants, please select a variant',
        );
      }

      const variant = product.variants.find((v) => v.id === dto.variant_id);
      if (!variant) throw new NotFoundError('Variant not found');

      if (!variant.is_active) {
        throw new BadRequestError('Variant is not active');
      }

      variantId = variant.id;
      selectedVariant = variant;
    }

    const existingItem = await this.cartRepository.findCartItem({
      cartId: cart.id,
      productId: product.id,
      variantId,
    });
    const requestedQuantity = (existingItem?.quantity ?? 0) + dto.quantity;
    assertAvailableQuantity(selectedVariant ?? product, requestedQuantity);

    if (existingItem) {
      return this.cartRepository.updateCartItemQuantity(
        existingItem.id,
        requestedQuantity,
      );
    }

    return this.cartRepository.createCartItem({
      cart_id: cart.id,
      product_id: product.id,
      variant_id: variantId,
      quantity: dto.quantity,
    });
  }
}

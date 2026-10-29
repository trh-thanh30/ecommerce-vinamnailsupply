import { Injectable } from '@nestjs/common';
import { Prisma, customer_tier } from '@prisma/client';
import { CartRepository } from '../repositories/cart.repository';
import { ResolvedCart, attachResolvedPrices } from './cart-business-rules';
import {
  CartPromotionService,
  CartWithPricing,
} from './cart-promotion.service';

export type EmptyCart = {
  id: null;
  customer_id: null;
  created_at: null;
  updated_at: null;
  items: [];
  summary: {
    subtotal: 0;
    discount_amount: 0;
    total: 0;
  };
};

@Injectable()
export class GetCartUseCase {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly cartPromotionService: CartPromotionService,
  ) {}

  async execute(
    customerId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<CartWithPricing<ResolvedCart>>;
  async execute(
    customerId: undefined,
    tx?: Prisma.TransactionClient,
  ): Promise<EmptyCart>;
  async execute(
    customerId?: string,
    tx?: Prisma.TransactionClient,
  ): Promise<CartWithPricing<ResolvedCart> | EmptyCart> {
    if (!customerId) {
      return this.buildEmptyCart();
    }

    const client = this.cartRepository.client(tx);
    const customerTier = await this.getCustomerTier(customerId, tx);

    const cart =
      (await this.cartRepository.findCartByCustomerId(customerId, client)) ??
      (await this.cartRepository.createCart(customerId, client));

    const resolvedCart = attachResolvedPrices(cart, customerTier);

    return this.cartPromotionService.applyProductQuantityDiscounts(
      resolvedCart,
      customerTier,
      customerId,
    );
  }

  private buildEmptyCart(): EmptyCart {
    return {
      id: null,
      customer_id: null,
      created_at: null,
      updated_at: null,
      items: [],
      summary: {
        subtotal: 0,
        discount_amount: 0,
        total: 0,
      },
    };
  }

  async getCustomerTier(customerId: string, tx?: Prisma.TransactionClient) {
    const customer = await this.cartRepository.findCustomerTier(
      customerId,
      this.cartRepository.client(tx),
    );

    return customer?.customer_tier ?? customer_tier.MEMBER;
  }
}

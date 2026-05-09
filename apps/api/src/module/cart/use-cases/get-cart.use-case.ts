import { Injectable } from '@nestjs/common';
import { Prisma, customer_tier } from '@prisma/client';
import { CartRepository } from '../repository/cart.repository';
import { attachResolvedPrices } from './cart-business-rules';

@Injectable()
export class GetCartUseCase {
  constructor(private readonly cartRepository: CartRepository) {}

  async execute(customerId: string, tx?: Prisma.TransactionClient) {
    const client = this.cartRepository.client(tx);
    const customerTier = await this.getCustomerTier(customerId, tx);

    const cart =
      (await this.cartRepository.findCartByCustomerId(customerId, client)) ??
      (await this.cartRepository.createCart(customerId, client));

    return attachResolvedPrices(cart, customerTier);
  }

  async getCustomerTier(customerId: string, tx?: Prisma.TransactionClient) {
    const customer = await this.cartRepository.findCustomerTier(
      customerId,
      this.cartRepository.client(tx),
    );

    return customer?.user?.customer_tier ?? customer_tier.MEMBER;
  }
}

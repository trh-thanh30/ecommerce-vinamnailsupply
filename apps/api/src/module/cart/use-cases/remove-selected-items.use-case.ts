import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CartRepository } from '../repositories/cart.repository';

@Injectable()
export class RemoveSelectedItemsUseCase {
  constructor(private readonly cartRepository: CartRepository) {}

  execute(
    cartId: string,
    selectedItemIds: string[],
    tx: Prisma.TransactionClient,
  ) {
    return this.cartRepository.deleteSelectedCartItems(
      cartId,
      selectedItemIds,
      tx,
    );
  }
}

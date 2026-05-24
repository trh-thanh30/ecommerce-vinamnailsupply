import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart.dto';
import { AddCartItemUseCase } from './use-cases/add-cart-item.use-case';
import { ClearCartUseCase } from './use-cases/clear-cart.use-case';
import { GetCartWithTotalsUseCase } from './use-cases/get-cart-with-totals.use-case';
import { GetCartUseCase } from './use-cases/get-cart.use-case';
import { GetSelectedItemsWithTotalsUseCase } from './use-cases/get-selected-items-with-totals.use-case';
import { MergeCartUseCase } from './use-cases/merge-cart.use-case';
import { RemoveCartItemUseCase } from './use-cases/remove-cart-item.use-case';
import { RemoveSelectedItemsUseCase } from './use-cases/remove-selected-items.use-case';
import { UpdateCartItemUseCase } from './use-cases/update-cart-item.use-case';

@Injectable()
export class CartService {
  constructor(
    private readonly getCartUseCase: GetCartUseCase,
    private readonly getCartWithTotalsUseCase: GetCartWithTotalsUseCase,
    private readonly getSelectedItemsWithTotalsUseCase: GetSelectedItemsWithTotalsUseCase,
    private readonly removeSelectedItemsUseCase: RemoveSelectedItemsUseCase,
    private readonly clearCartUseCase: ClearCartUseCase,
    private readonly addCartItemUseCase: AddCartItemUseCase,
    private readonly updateCartItemUseCase: UpdateCartItemUseCase,
    private readonly removeCartItemUseCase: RemoveCartItemUseCase,
    private readonly mergeCartUseCase: MergeCartUseCase,
  ) {}

  getCart(customerId?: string, tx?: Prisma.TransactionClient) {
    if (!customerId) {
      return this.getCartUseCase.execute(undefined, tx);
    }

    return this.getCartUseCase.execute(customerId, tx);
  }

  getCartWithTotals(customerId: string, tx?: Prisma.TransactionClient) {
    return this.getCartWithTotalsUseCase.execute(customerId, tx);
  }

  getSelectedItemsWithTotals(
    customerId: string,
    selectedItemIds: string[],
    tx?: Prisma.TransactionClient,
  ) {
    return this.getSelectedItemsWithTotalsUseCase.execute(
      customerId,
      selectedItemIds,
      tx,
    );
  }

  removeSelectedItems(
    cartId: string,
    selectedItemIds: string[],
    tx: Prisma.TransactionClient,
  ) {
    return this.removeSelectedItemsUseCase.execute(cartId, selectedItemIds, tx);
  }

  clearCart(customerId: string, tx?: Prisma.TransactionClient) {
    return this.clearCartUseCase.execute(customerId, tx);
  }

  addItem(dto: AddCartItemDto, customerId: string) {
    return this.addCartItemUseCase.execute(dto, customerId);
  }

  updateItem(itemId: string, dto: UpdateCartItemDto, customerId: string) {
    return this.updateCartItemUseCase.execute(itemId, dto, customerId);
  }

  removeItem(itemId: string, customerId: string) {
    return this.removeCartItemUseCase.execute(itemId, customerId);
  }

  mergeCart(guestCustomerId: string, userCustomerId: string) {
    return this.mergeCartUseCase.execute(guestCustomerId, userCustomerId);
  }
}

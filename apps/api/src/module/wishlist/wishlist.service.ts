import { Injectable } from '@nestjs/common';
import { AddWishListDto } from './dto/add-wishlist.dto';
import {
  AddWishlistItemUseCase,
  AddWishlistResult,
} from './use-cases/add-wishlist-item.use-case';
import { ListWishlistUseCase } from './use-cases/list-wishlist.use-case';
import { MergeWishlistUseCase } from './use-cases/merge-wishlist.use-case';
import { RemoveAllWishlistUseCase } from './use-cases/remove-all-wishlist.use-case';

@Injectable()
export class WishlistService {
  constructor(
    private readonly addWishlistItemUseCase: AddWishlistItemUseCase,
    private readonly listWishlistUseCase: ListWishlistUseCase,
    private readonly removeAllWishlistUseCase: RemoveAllWishlistUseCase,
    private readonly mergeWishlistUseCase: MergeWishlistUseCase,
  ) {}

  addItem(dto: AddWishListDto, customerId: string): Promise<AddWishlistResult> {
    return this.addWishlistItemUseCase.execute(dto, customerId);
  }

  findAll(customerId?: string) {
    if (!customerId) return { items: [] };

    return this.listWishlistUseCase.execute(customerId);
  }

  removeAll(customerId?: string) {
    if (!customerId) return true;

    return this.removeAllWishlistUseCase.execute(customerId);
  }

  mergeWishlist(guestCustomerId: string, userCustomerId: string) {
    return this.mergeWishlistUseCase.execute(guestCustomerId, userCustomerId);
  }
}

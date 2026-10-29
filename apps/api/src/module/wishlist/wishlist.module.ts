import { Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CustomerModule } from 'app/module/customer/customer.module';
import { WishlistRepository } from './repositories/wishlist.repository';
import { AddWishlistItemUseCase } from './use-cases/add-wishlist-item.use-case';
import { ListWishlistUseCase } from './use-cases/list-wishlist.use-case';
import { MergeWishlistUseCase } from './use-cases/merge-wishlist.use-case';
import { RemoveAllWishlistUseCase } from './use-cases/remove-all-wishlist.use-case';
import { WishlistController } from './wishlist.controller';
import { WishlistService } from './wishlist.service';

@Module({
  imports: [CustomerModule],
  controllers: [WishlistController],
  providers: [
    WishlistService,
    WishlistRepository,
    PrismaService,
    AddWishlistItemUseCase,
    ListWishlistUseCase,
    RemoveAllWishlistUseCase,
    MergeWishlistUseCase,
  ],
  exports: [WishlistService],
})
export class WishlistModule {}

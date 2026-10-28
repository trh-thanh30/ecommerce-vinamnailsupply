import { Module } from '@nestjs/common';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { CustomerModule } from 'app/module/customer/customer.module';
import { CartController } from './cart.controller';
import { CartRepository } from './repositories/cart.repository';
import { CartService } from './cart.service';
import { AddCartItemUseCase } from './use-cases/add-cart-item.use-case';
import { CartPromotionService } from './use-cases/cart-promotion.service';
import { ClearCartUseCase } from './use-cases/clear-cart.use-case';
import { GetCartWithTotalsUseCase } from './use-cases/get-cart-with-totals.use-case';
import { GetCartUseCase } from './use-cases/get-cart.use-case';
import { GetSelectedItemsWithTotalsUseCase } from './use-cases/get-selected-items-with-totals.use-case';
import { MergeCartUseCase } from './use-cases/merge-cart.use-case';
import { RemoveCartItemUseCase } from './use-cases/remove-cart-item.use-case';
import { RemoveSelectedItemsUseCase } from './use-cases/remove-selected-items.use-case';
import { UpdateCartItemUseCase } from './use-cases/update-cart-item.use-case';

@Module({
  imports: [PrismaModule, CustomerModule],
  controllers: [CartController],
  providers: [
    CartService,
    CartRepository,
    CartPromotionService,
    GetCartUseCase,
    GetCartWithTotalsUseCase,
    GetSelectedItemsWithTotalsUseCase,
    RemoveSelectedItemsUseCase,
    ClearCartUseCase,
    AddCartItemUseCase,
    UpdateCartItemUseCase,
    RemoveCartItemUseCase,
    MergeCartUseCase,
  ],
  exports: [CartService],
})
export class CartModule {}

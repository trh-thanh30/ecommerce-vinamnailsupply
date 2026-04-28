import { forwardRef, Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { InventoryModule } from '../inventory/inventory.module';
import { ProductModule } from '../product/product.module';
import { ProductVariantController } from './product-variant.controller';
import { ProductVariantService } from './product-variant.service';
import { ProductVariantRepository } from './repository/product-variant.repository';
import { CreateProductVariantUseCase } from './use-cases/create-product-variant.use-case';
import { GetProductVariantUseCase } from './use-cases/get-product-variant.use-case';
import { ListProductVariantsUseCase } from './use-cases/list-product-variants.use-case';
import { RemoveProductVariantUseCase } from './use-cases/remove-product-variant.use-case';
import { UpdateProductVariantUseCase } from './use-cases/update-product-variant.use-case';

@Module({
  imports: [forwardRef(() => ProductModule), InventoryModule],
  controllers: [ProductVariantController],
  providers: [
    ProductVariantService,
    ProductVariantRepository,
    CreateProductVariantUseCase,
    ListProductVariantsUseCase,
    GetProductVariantUseCase,
    UpdateProductVariantUseCase,
    RemoveProductVariantUseCase,
    PrismaService,
  ],
  exports: [ProductVariantService],
})
export class ProductVariantModule {}

import { forwardRef, Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { TagModule } from 'app/module/tag/tag.module';
import { AssetsModule } from '../assets/assets.module';
import { InventoryModule } from '../inventory/inventory.module';
import { ProductVariantModule } from '../product-variant/product-variant.module';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';
import { GenerateProductSkuUseCase } from './use-cases/generate-sku.use-case';

@Module({
  imports: [
    AssetsModule,
    TagModule,
    InventoryModule,
    forwardRef(() => ProductVariantModule),
  ],
  controllers: [ProductController],
  providers: [ProductService, PrismaService, GenerateProductSkuUseCase],
  exports: [ProductService, GenerateProductSkuUseCase],
})
export class ProductModule {}

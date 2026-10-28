import { forwardRef, Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { RedisModule } from 'app/database/redis/redis.module';
import { TagModule } from 'app/module/tag/tag.module';
import { TaxCategoryModule } from 'app/module/tax-category/tax-category.module';
import { ExcelTemplateModule } from 'common/excel-template/excel-template.module';
import { AssetsModule } from '../assets/assets.module';
import { CategoryModule } from '../category/category.module';
import { InventoryModule } from '../inventory/inventory.module';
import { ProductVariantModule } from '../product-variant/product-variant.module';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';
import { ProductRepository } from './repositories/product.repository';
import { CreateProductUseCase } from './use-cases/create-product.use-case';
import { ExportProductsUseCase } from './use-cases/export-products.use-case';
import { GenerateProductSkuUseCase } from './use-cases/generate-sku.use-case';
import { GetGlobalProductStatsUseCase } from './use-cases/get-global-product-stats.use-case';
import { GetPopularProductsUseCase } from './use-cases/get-popular-products.use-case';
import { GetProductStatsUseCase } from './use-cases/get-product-stats.use-case';
import { GetProductUseCase } from './use-cases/get-product.use-case';
import { HardDeleteProductUseCase } from './use-cases/hard-delete-product.use-case';
import { ListProductsUseCase } from './use-cases/list-products.use-case';
import { ResolveHomepageProductSectionUseCase } from './use-cases/resolve-homepage-product-section.use-case';
import { ListProductFeedUseCase } from './use-cases/list-product-feed.use-case';
import { ListRelatedProductsUseCase } from './use-cases/list-related-products.use-case';
import { RecordProductViewUseCase } from './use-cases/record-product-view.use-case';
import { RemoveProductUseCase } from './use-cases/remove-product.use-case';
import { UpdateProductUseCase } from './use-cases/update-product.use-case';

@Module({
  imports: [
    ExcelTemplateModule,
    AssetsModule,
    forwardRef(() => CategoryModule),
    TagModule,
    RedisModule,
    TaxCategoryModule,
    InventoryModule,
    forwardRef(() => ProductVariantModule),
  ],
  controllers: [ProductController],
  providers: [
    ProductService,
    ProductRepository,
    PrismaService,
    GenerateProductSkuUseCase,
    CreateProductUseCase,
    ListProductsUseCase,
    ResolveHomepageProductSectionUseCase,
    ListProductFeedUseCase,
    ListRelatedProductsUseCase,
    GetProductUseCase,
    HardDeleteProductUseCase,
    UpdateProductUseCase,
    RemoveProductUseCase,
    GetProductStatsUseCase,
    GetPopularProductsUseCase,
    GetGlobalProductStatsUseCase,
    ExportProductsUseCase,
    RecordProductViewUseCase,
  ],
  exports: [
    ProductService,
    GenerateProductSkuUseCase,
    HardDeleteProductUseCase,
  ],
})
export class ProductModule {}

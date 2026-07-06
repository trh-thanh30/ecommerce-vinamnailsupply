import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { jobsConfig, storageConfig } from 'app/config';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { RedisModule } from 'app/database/redis/redis.module';
import { AssetsModule } from '../assets/assets.module';
import { ProductModule } from '../product/product.module';
import { ProductImportCatalogRepository } from './committing/product-import-catalog.repository';
import { ProductImportCleanupTelegramService } from './notifications/product-import-cleanup-telegram.service';
import { ProductImportExcelParser } from './parsers/product-import-excel.parser';
import { productImportConfig } from './product-import.config';
import { ProductImportController } from './product-import.controller';
import { ProductImportService } from './product-import.service';
import { ProductImportSessionRepository } from './session/product-import-session.repository';
import { AssignProductImportSkusUseCase } from './use-cases/assign-product-import-skus.use-case';
import { CancelProductImportSessionUseCase } from './use-cases/cancel-product-import-session.use-case';
import { ProductImportCleanupService } from './product-import-cleanup.service';
import { CommitProductImportUseCase } from './use-cases/commit-product-import.use-case';
import { ConvertProductImportImagesUseCase } from './use-cases/convert-product-import-images.use-case';
import { CreateProductImportSessionUseCase } from './use-cases/create-product-import-session.use-case';
import { DeleteProductImportSessionUseCase } from './use-cases/delete-product-import-session.use-case';
import { GetProductImportSessionUseCase } from './use-cases/get-product-import-session.use-case';
import { ProcessProductImportSessionUseCase } from './use-cases/process-product-import-session.use-case';
import { ProductImportMapper } from './use-cases/product-import-mapper';
import { QueueProductImportCommitUseCase } from './use-cases/queue-product-import-commit.use-case';
import { UpdateProductImportItemUseCase } from './use-cases/update-product-import-item.use-case';
import { UpdateProductImportMappingUseCase } from './use-cases/update-product-import-mapping.use-case';
import { UpdateProductImportSelectionUseCase } from './use-cases/update-product-import-selection.use-case';
import { UpdateProductImportCategoryMappingUseCase } from './use-cases/update-product-import-category-mapping.use-case';
import { ProductImportValidator } from './validators/product-import.validator';

const sessionProviders = [
  ProductImportSessionRepository,
  CancelProductImportSessionUseCase,
  CreateProductImportSessionUseCase,
  GetProductImportSessionUseCase,
  UpdateProductImportMappingUseCase,
  UpdateProductImportItemUseCase,
  UpdateProductImportSelectionUseCase,
  UpdateProductImportCategoryMappingUseCase,
  DeleteProductImportSessionUseCase,
];

const parsingProviders = [
  ProductImportExcelParser,
  ProductImportMapper,
  ProductImportValidator,
  AssignProductImportSkusUseCase,
  ProcessProductImportSessionUseCase,
];

const committingProviders = [
  ProductImportCatalogRepository,
  ConvertProductImportImagesUseCase,
  CommitProductImportUseCase,
];

const queueProviders = [QueueProductImportCommitUseCase];

const cleanupProviders = [
  ProductImportCleanupService,
  ProductImportCleanupTelegramService,
];

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    AssetsModule,
    ProductModule,
    ConfigModule.forFeature(productImportConfig),
    ConfigModule.forFeature(storageConfig),
    ConfigModule.forFeature(jobsConfig),
    BullModule.registerQueue({ name: 'product-import' }),
  ],
  providers: [
    ProductImportService,
    ...sessionProviders,
    ...parsingProviders,
    ...committingProviders,
    ...queueProviders,
    ...cleanupProviders,
  ],
  exports: [
    ProductImportService,
    ...sessionProviders,
    ...parsingProviders,
    ...committingProviders,
    ...queueProviders,
  ],
})
export class ProductImportCoreModule {}

@Module({
  imports: [ProductImportCoreModule],
  controllers: [ProductImportController],
})
export class ProductImportModule {}

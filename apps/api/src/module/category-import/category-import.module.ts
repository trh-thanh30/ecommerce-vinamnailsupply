import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { BullModule } from '@nestjs/bullmq';
import { ExcelImportParser } from 'app/common/importing/excel-import.parser';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { memoryStorage } from 'multer';
import { AssetsModule } from '../assets/assets.module';
import { CategoryImportController } from './category-import.controller';
import { CategoryImportMapper } from './category-import.mapper';
import { CategoryImportProcessor } from './category-import.processor';
import { CategoryImportService } from './category-import.service';
import { CategoryImportValidator } from './category-import.validator';
import { CategoryImportCatalogRepository } from './committing/category-import-catalog.repository';
import { CategoryImportSessionRepository } from './session/category-import-session.repository';
import { CommitCategoryImportUseCase } from './use-cases/commit-category-import.use-case';
import { CreateCategoryImportSessionUseCase } from './use-cases/create-category-import-session.use-case';
import { DeleteCategoryImportSessionUseCase } from './use-cases/delete-category-import-session.use-case';
import { GetCategoryImportSessionUseCase } from './use-cases/get-category-import-session.use-case';
import { ProcessCategoryImportSessionUseCase } from './use-cases/process-category-import-session.use-case';
import { QueueCategoryImportCommitUseCase } from './use-cases/queue-category-import-commit.use-case';
import { UpdateCategoryImportMappingUseCase } from './use-cases/update-category-import-mapping.use-case';
import { UpdateCategoryImportSelectionUseCase } from './use-cases/update-category-import-selection.use-case';
import { CancelCategoryImportSessionUseCase } from './use-cases/cancel-category-import-session.use-case';

const sessionProviders = [
  CategoryImportSessionRepository,
  CreateCategoryImportSessionUseCase,
  GetCategoryImportSessionUseCase,
  UpdateCategoryImportMappingUseCase,
  UpdateCategoryImportSelectionUseCase,
  DeleteCategoryImportSessionUseCase,
  CancelCategoryImportSessionUseCase,
];

const parsingProviders = [
  ExcelImportParser,
  CategoryImportMapper,
  CategoryImportValidator,
  ProcessCategoryImportSessionUseCase,
];

const committingProviders = [
  CategoryImportCatalogRepository,
  CommitCategoryImportUseCase,
  QueueCategoryImportCommitUseCase,
  CategoryImportProcessor,
];

@Module({
  imports: [
    PrismaModule,
    AssetsModule,
    MulterModule.register({
      storage: memoryStorage(),
    }),
    BullModule.registerQueue({
      name: 'category-import',
    }),
  ],
  controllers: [CategoryImportController],
  providers: [
    ...sessionProviders,
    ...parsingProviders,
    ...committingProviders,
    CategoryImportService,
  ],
})
export class CategoryImportModule {}

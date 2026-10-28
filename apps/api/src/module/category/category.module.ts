import { forwardRef, Module } from '@nestjs/common';
import { AssetsModule } from '../assets/assets.module';
import { ProductModule } from '../product/product.module';
import { PrismaService } from '../../database/prisma/prisma.service';
import { CategoryController } from './category.controller';
import { CategoryService } from './category.service';
import { CategoryRepository } from './repositories/category.repository';
import { CategoryBusinessRules } from './use-cases/category-business-rules';
import { CreateCategoryUseCase } from './use-cases/create-category.use-case';
import { ExportCategoriesUseCase } from './use-cases/export-categories.use-case';
import { GetCategoryStatsUseCase } from './use-cases/get-category-stats.use-case';
import { GetCategoryTreeUseCase } from './use-cases/get-category-tree.use-case';
import { GetCategoryUseCase } from './use-cases/get-category.use-case';
import { HardDeleteCategoryUseCase } from './use-cases/hard-delete-category.use-case';
import { ListCategoriesUseCase } from './use-cases/list-categories.use-case';
import { RemoveCategoryUseCase } from './use-cases/remove-category.use-case';
import { ReorderCategoriesUseCase } from './use-cases/reorder-categories.use-case';
import { UpdateCategoryUseCase } from './use-cases/update-category.use-case';

@Module({
  imports: [AssetsModule, forwardRef(() => ProductModule)],
  controllers: [CategoryController],
  providers: [
    CategoryService,
    CategoryRepository,
    PrismaService,
    CategoryBusinessRules,
    CreateCategoryUseCase,
    ListCategoriesUseCase,
    GetCategoryUseCase,
    GetCategoryTreeUseCase,
    GetCategoryStatsUseCase,
    HardDeleteCategoryUseCase,
    UpdateCategoryUseCase,
    RemoveCategoryUseCase,
    ReorderCategoriesUseCase,
    ExportCategoriesUseCase,
  ],
  exports: [CategoryService, CategoryRepository],
})
export class CategoryModule {}

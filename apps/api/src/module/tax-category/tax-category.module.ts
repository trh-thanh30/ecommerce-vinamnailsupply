import { Module } from '@nestjs/common';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { TaxCategoryRepository } from './repositories/tax-category.repository';
import { TaxCategoryController } from './tax-category.controller';
import { TaxCategoryService } from './tax-category.service';
import { AssertActiveTaxCategoryUseCase } from './use-cases/assert-active-tax-category.use-case';
import { CreateTaxCategoryUseCase } from './use-cases/create-tax-category.use-case';
import { GetDefaultTaxCategoryUseCase } from './use-cases/get-default-tax-category.use-case';
import { GetTaxProductionAuditUseCase } from './use-cases/get-tax-production-audit.use-case';
import { GetTaxCategoryUseCase } from './use-cases/get-tax-category.use-case';
import { ListAllTaxCategoriesUseCase } from './use-cases/list-all-tax-categories.use-case';
import { ListActiveTaxCategoriesUseCase } from './use-cases/list-active-tax-categories.use-case';
import { UpdateTaxCategoryUseCase } from './use-cases/update-tax-category.use-case';

@Module({
  imports: [PrismaModule],
  controllers: [TaxCategoryController],
  providers: [
    TaxCategoryRepository,
    TaxCategoryService,
    ListActiveTaxCategoriesUseCase,
    GetDefaultTaxCategoryUseCase,
    AssertActiveTaxCategoryUseCase,
    CreateTaxCategoryUseCase,
    ListAllTaxCategoriesUseCase,
    GetTaxCategoryUseCase,
    UpdateTaxCategoryUseCase,
    GetTaxProductionAuditUseCase,
  ],
  exports: [TaxCategoryService],
})
export class TaxCategoryModule {}

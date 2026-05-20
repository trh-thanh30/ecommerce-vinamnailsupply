import { Module } from '@nestjs/common';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { TaxCategoryRepository } from './repository/tax-category.repository';
import { TaxCategoryController } from './tax-category.controller';
import { TaxCategoryService } from './tax-category.service';
import { AssertActiveTaxCategoryUseCase } from './use-cases/assert-active-tax-category.use-case';
import { CreateTaxCategoryUseCase } from './use-cases/create-tax-category.use-case';
import { GetDefaultTaxCategoryUseCase } from './use-cases/get-default-tax-category.use-case';
import { ListActiveTaxCategoriesUseCase } from './use-cases/list-active-tax-categories.use-case';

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
  ],
  exports: [TaxCategoryService],
})
export class TaxCategoryModule {}

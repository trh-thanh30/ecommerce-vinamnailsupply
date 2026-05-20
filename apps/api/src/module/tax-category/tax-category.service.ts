import { Injectable } from '@nestjs/common';
import { AssertActiveTaxCategoryUseCase } from './use-cases/assert-active-tax-category.use-case';
import { CreateTaxCategoryUseCase } from './use-cases/create-tax-category.use-case';
import { GetDefaultTaxCategoryUseCase } from './use-cases/get-default-tax-category.use-case';
import { ListActiveTaxCategoriesUseCase } from './use-cases/list-active-tax-categories.use-case';
import { CreateTaxCategoryDto } from './dto/tax-category.dto';

@Injectable()
export class TaxCategoryService {
  constructor(
    private readonly listActiveTaxCategoriesUseCase: ListActiveTaxCategoriesUseCase,
    private readonly getDefaultTaxCategoryUseCase: GetDefaultTaxCategoryUseCase,
    private readonly assertActiveTaxCategoryUseCase: AssertActiveTaxCategoryUseCase,
    private readonly createTaxCategoryUseCase: CreateTaxCategoryUseCase,
  ) {}

  listActive() {
    return this.listActiveTaxCategoriesUseCase.execute();
  }

  getDefault() {
    return this.getDefaultTaxCategoryUseCase.execute();
  }

  assertActive(id: string) {
    return this.assertActiveTaxCategoryUseCase.execute(id);
  }

  create(dto: CreateTaxCategoryDto) {
    return this.createTaxCategoryUseCase.execute(dto);
  }
}

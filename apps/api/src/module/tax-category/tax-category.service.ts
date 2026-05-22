import { Injectable } from '@nestjs/common';
import {
  CreateTaxCategoryDto,
  UpdateTaxCategoryDto,
} from './dto/tax-category.dto';
import { AssertActiveTaxCategoryUseCase } from './use-cases/assert-active-tax-category.use-case';
import { CreateTaxCategoryUseCase } from './use-cases/create-tax-category.use-case';
import { GetDefaultTaxCategoryUseCase } from './use-cases/get-default-tax-category.use-case';
import { GetTaxProductionAuditUseCase } from './use-cases/get-tax-production-audit.use-case';
import { GetTaxCategoryUseCase } from './use-cases/get-tax-category.use-case';
import { ListAllTaxCategoriesUseCase } from './use-cases/list-all-tax-categories.use-case';
import { ListActiveTaxCategoriesUseCase } from './use-cases/list-active-tax-categories.use-case';
import { UpdateTaxCategoryUseCase } from './use-cases/update-tax-category.use-case';

@Injectable()
export class TaxCategoryService {
  constructor(
    private readonly listActiveTaxCategoriesUseCase: ListActiveTaxCategoriesUseCase,
    private readonly getDefaultTaxCategoryUseCase: GetDefaultTaxCategoryUseCase,
    private readonly assertActiveTaxCategoryUseCase: AssertActiveTaxCategoryUseCase,
    private readonly createTaxCategoryUseCase: CreateTaxCategoryUseCase,
    private readonly listAllTaxCategoriesUseCase: ListAllTaxCategoriesUseCase,
    private readonly getTaxCategoryUseCase: GetTaxCategoryUseCase,
    private readonly updateTaxCategoryUseCase: UpdateTaxCategoryUseCase,
    private readonly getTaxProductionAuditUseCase: GetTaxProductionAuditUseCase,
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

  listAll() {
    return this.listAllTaxCategoriesUseCase.execute();
  }

  getProductionAudit() {
    return this.getTaxProductionAuditUseCase.execute();
  }

  findOne(id: string) {
    return this.getTaxCategoryUseCase.execute(id);
  }

  update(id: string, dto: UpdateTaxCategoryDto) {
    return this.updateTaxCategoryUseCase.execute(id, dto);
  }
}

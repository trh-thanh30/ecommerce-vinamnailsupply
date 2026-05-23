import { Injectable } from '@nestjs/common';
import { TaxCategoryRepository } from '../repository/tax-category.repository';

@Injectable()
export class ListAllTaxCategoriesUseCase {
  constructor(private readonly taxCategoryRepository: TaxCategoryRepository) {}

  execute() {
    return this.taxCategoryRepository.listAll();
  }
}

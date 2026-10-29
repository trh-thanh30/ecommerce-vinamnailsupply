import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { TaxCategoryRepository } from '../repositories/tax-category.repository';

@Injectable()
export class GetDefaultTaxCategoryUseCase {
  constructor(private readonly taxCategoryRepository: TaxCategoryRepository) {}

  async execute() {
    const defaultCategory =
      await this.taxCategoryRepository.findDefaultActive();

    if (defaultCategory) {
      return defaultCategory;
    }

    const fallbackCategory = await this.taxCategoryRepository.findFirstActive();

    if (!fallbackCategory) {
      throw new NotFoundError('Default tax category not found');
    }

    return fallbackCategory;
  }
}

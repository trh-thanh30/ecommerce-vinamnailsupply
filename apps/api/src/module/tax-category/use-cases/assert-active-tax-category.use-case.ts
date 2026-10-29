import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { TaxCategoryRepository } from '../repositories/tax-category.repository';

@Injectable()
export class AssertActiveTaxCategoryUseCase {
  constructor(private readonly taxCategoryRepository: TaxCategoryRepository) {}

  async execute(id: string) {
    const taxCategory = await this.taxCategoryRepository.findActiveById(id);

    if (!taxCategory) {
      throw new NotFoundError('Tax category not found');
    }

    return taxCategory;
  }
}

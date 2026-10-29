import { Injectable } from '@nestjs/common';
import { TaxCategoryRepository } from '../repositories/tax-category.repository';

@Injectable()
export class GetTaxProductionAuditUseCase {
  constructor(private readonly taxCategoryRepository: TaxCategoryRepository) {}

  execute() {
    return this.taxCategoryRepository.getProductionAudit();
  }
}

import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ConflictError } from 'app/common/response';
import { CreateTaxCategoryDto } from '../dto/tax-category.dto';
import { TaxCategoryRepository } from '../repositories/tax-category.repository';

@Injectable()
export class CreateTaxCategoryUseCase {
  constructor(private readonly taxCategoryRepository: TaxCategoryRepository) {}

  async execute(dto: CreateTaxCategoryDto) {
    const code = this.normalizeCode(dto.code);
    const existing = await this.taxCategoryRepository.findByCode(code);

    if (existing) {
      throw new ConflictError('Tax category code already exists');
    }

    return this.taxCategoryRepository.transaction(async (tx) => {
      if (dto.is_default) {
        await this.taxCategoryRepository.clearDefault(tx);
      }

      return this.taxCategoryRepository.create(
        {
          code,
          name: dto.name.trim(),
          description: dto.description?.trim() || null,
          rate: new Prisma.Decimal(dto.rate),
          is_active: dto.is_active ?? true,
          is_default: dto.is_default ?? false,
        },
        tx,
      );
    });
  }

  private normalizeCode(code: string) {
    return code.trim().toUpperCase().replace(/\s+/g, '_');
  }
}

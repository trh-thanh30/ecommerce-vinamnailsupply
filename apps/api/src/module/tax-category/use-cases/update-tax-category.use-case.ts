import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ConflictError } from 'app/common/response';
import { UpdateTaxCategoryDto } from '../dto/tax-category.dto';
import { TaxCategoryRepository } from '../repositories/tax-category.repository';
import { GetTaxCategoryUseCase } from './get-tax-category.use-case';

@Injectable()
export class UpdateTaxCategoryUseCase {
  constructor(
    private readonly taxCategoryRepository: TaxCategoryRepository,
    private readonly getTaxCategoryUseCase: GetTaxCategoryUseCase,
  ) {}

  async execute(id: string, dto: UpdateTaxCategoryDto) {
    await this.getTaxCategoryUseCase.execute(id);
    const normalizedCode =
      dto.code === undefined ? undefined : this.normalizeCode(dto.code);

    if (normalizedCode) {
      const existing =
        await this.taxCategoryRepository.findByCode(normalizedCode);

      if (existing && existing.id !== id) {
        throw new ConflictError('Tax category code already exists');
      }
    }

    const data: Prisma.TaxCategoryUpdateInput = {
      ...(normalizedCode !== undefined ? { code: normalizedCode } : {}),
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(dto.description !== undefined
        ? { description: dto.description?.trim() || null }
        : {}),
      ...(dto.rate !== undefined ? { rate: new Prisma.Decimal(dto.rate) } : {}),
      ...(dto.is_active !== undefined ? { is_active: dto.is_active } : {}),
      ...(dto.is_default !== undefined ? { is_default: dto.is_default } : {}),
    };

    return this.taxCategoryRepository.transaction(async (tx) => {
      if (dto.is_default) {
        await this.taxCategoryRepository.clearDefault(tx);
      }

      return this.taxCategoryRepository.update(id, data, tx);
    });
  }

  private normalizeCode(code: string) {
    return code.trim().toUpperCase().replace(/\s+/g, '_');
  }
}

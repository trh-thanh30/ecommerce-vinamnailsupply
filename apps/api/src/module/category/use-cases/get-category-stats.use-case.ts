import { Injectable } from '@nestjs/common';
import { CategoryRepository } from '../repositories/category.repository';

@Injectable()
export class GetCategoryStatsUseCase {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async execute(): Promise<{
    total: number;
    active: number;
    inactive: number;
  }> {
    const groups = await this.categoryRepository.groupByActiveStatus();

    const active = groups.find((group) => group.is_active)?._count._all ?? 0;
    const inactive =
      groups.find((group) => group.is_active === false)?._count._all ?? 0;

    return { total: active + inactive, active, inactive };
  }
}

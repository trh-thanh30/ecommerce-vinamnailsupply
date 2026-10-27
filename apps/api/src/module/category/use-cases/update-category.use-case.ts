import { Injectable } from '@nestjs/common';
import { Category } from '@prisma/client';
import { UpdateCategoryDto } from '../dto/update-category.dto';
import { CategoryRepository } from '../repositories/category.repository';
import { CategoryBusinessRules } from './category-business-rules';

@Injectable()
export class UpdateCategoryUseCase {
  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly categoryBusinessRules: CategoryBusinessRules,
  ) {}

  async execute(id: string, dto: UpdateCategoryDto): Promise<Category> {
    const { child_ids, ...data } = dto;
    await this.categoryBusinessRules.ensureActiveCategoryExists(id);

    if (dto.parent_id) {
      this.categoryBusinessRules.ensureNotOwnParent(id, dto.parent_id);
      await this.categoryBusinessRules.ensureParentExists(dto.parent_id);
      await this.categoryBusinessRules.ensureNoCircularReference(
        id,
        dto.parent_id,
      );
    }

    const category = await this.categoryRepository.update(id, data);
    const currentCategory =
      await this.categoryBusinessRules.ensureActiveCategoryExists(id);

    if (child_ids !== undefined) {
      for (const childId of child_ids) {
        await this.categoryBusinessRules.ensureChildCanMoveToCategory(
          childId,
          id,
          currentCategory.parent_id,
        );
      }

      await this.categoryRepository.updateMany(
        { id: { in: child_ids } },
        { parent_id: id },
      );

      await this.categoryRepository.updateMany(
        {
          parent_id: id,
          id: { notIn: child_ids },
        },
        { parent_id: null },
      );
    }

    return category;
  }
}

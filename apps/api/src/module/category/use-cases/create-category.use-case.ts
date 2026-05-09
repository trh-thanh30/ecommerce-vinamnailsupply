import { Injectable } from '@nestjs/common';
import { Category } from '@prisma/client';
import { ConflictError } from 'app/common/response';
import { toSlug } from 'common/helpers/string.util';
import { CreateCategoryDto } from '../dto/create-category.dto';
import { CategoryRepository } from '../repository/category.repository';
import { CategoryBusinessRules } from './category-business-rules';

@Injectable()
export class CreateCategoryUseCase {
  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly categoryBusinessRules: CategoryBusinessRules,
  ) {}

  async execute(dto: CreateCategoryDto): Promise<Category> {
    const { child_ids, ...data } = dto;
    const slug = toSlug(dto.name);

    const existingByName = await this.categoryRepository.findExistingByName(
      dto.name,
    );
    if (existingByName) {
      throw new ConflictError(
        `Category with name "${dto.name}" already exists`,
      );
    }

    const existingBySlug = await this.categoryRepository.findBySlugValue(slug);
    if (existingBySlug) {
      throw new ConflictError(`Category with slug "${slug}" already exists`);
    }

    if (dto.parent_id) {
      await this.categoryBusinessRules.ensureParentExists(dto.parent_id);
    }

    const category = await this.categoryRepository.create({
      ...data,
      slug,
    });

    if (child_ids?.length) {
      for (const childId of child_ids) {
        if (dto.parent_id) {
          await this.categoryBusinessRules.ensureNoCircularReference(
            childId,
            dto.parent_id,
          );
          await this.categoryBusinessRules.ensureChildIsNotSibling(
            childId,
            dto.parent_id,
          );
        }
      }

      await this.categoryRepository.updateMany(
        { id: { in: child_ids } },
        { parent_id: category.id },
      );
    }

    return category;
  }
}

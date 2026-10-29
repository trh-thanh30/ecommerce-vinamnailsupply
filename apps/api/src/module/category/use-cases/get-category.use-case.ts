import { Injectable } from '@nestjs/common';
import { Category } from '@prisma/client';
import { NotFoundError } from 'app/common/response';
import { CategoryRepository } from '../repositories/category.repository';

@Injectable()
export class GetCategoryUseCase {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async findById(id: string): Promise<Category & { child_ids: string[] }> {
    const category = await this.categoryRepository.findOneWithChildren(id);

    if (!category || category.is_deleted) {
      throw new NotFoundError('Category not found');
    }

    const { children, ...rest } = category;
    return {
      ...rest,
      child_ids: children.map((child) => child.id),
    };
  }

  async findBySlug(slug: string): Promise<Category> {
    const category = await this.categoryRepository.findBySlug(slug);

    if (!category) {
      throw new NotFoundError(`Category with slug "${slug}" not found`);
    }

    return category;
  }
}

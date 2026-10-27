import { Injectable } from '@nestjs/common';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { CategoryRepository } from '../repositories/category.repository';

@Injectable()
export class CategoryBusinessRules {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async ensureActiveCategoryExists(id: string, message = 'Category not found') {
    const category = await this.categoryRepository.findById(id);
    if (!category || category.is_deleted) {
      throw new NotFoundError(message);
    }

    return category;
  }

  async ensureParentExists(parentId: string) {
    return this.ensureActiveCategoryExists(
      parentId,
      'Parent category not found',
    );
  }

  ensureNotOwnParent(categoryId: string, parentId: string) {
    if (categoryId === parentId) {
      throw new BadRequestError('A category cannot be its own parent');
    }
  }

  ensureNotOwnChild(categoryId: string, childId: string) {
    if (categoryId === childId) {
      throw new BadRequestError('A category cannot be its own child');
    }
  }

  async ensureNoCircularReference(categoryId: string, parentId: string) {
    let currentParentId: string | null = parentId;

    while (currentParentId) {
      if (currentParentId === categoryId) {
        throw new BadRequestError(
          'Circular parent-child relationship detected',
        );
      }

      const parent = await this.categoryRepository.findById(currentParentId);
      if (!parent?.parent_id) break;
      currentParentId = parent.parent_id;
    }
  }

  async ensureChildIsNotSibling(childId: string, parentId: string) {
    const child = await this.categoryRepository.findChildParentInfo(childId);
    if (child?.parent_id === parentId) {
      throw new BadRequestError(
        `Category "${child.name}" is already a sibling and cannot be a child`,
      );
    }
  }

  async ensureChildCanMoveToCategory(
    childId: string,
    categoryId: string,
    currentCategoryParentId: string | null,
  ) {
    this.ensureNotOwnChild(categoryId, childId);
    await this.ensureNoCircularReference(childId, categoryId);

    const child = await this.categoryRepository.findChildParentInfo(childId);
    if (
      child?.parent_id === currentCategoryParentId &&
      child.parent_id !== null
    ) {
      throw new BadRequestError(
        `Category "${child.name}" is a sibling and cannot be assigned as a child`,
      );
    }
  }
}

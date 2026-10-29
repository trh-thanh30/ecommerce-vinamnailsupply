import { Injectable } from '@nestjs/common';
import { CategoryRepository } from '../repositories/category.repository';
import { buildCategoryTree, CategoryTreeNode } from './category-tree.util';

@Injectable()
export class GetCategoryTreeUseCase {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async execute(): Promise<CategoryTreeNode[]> {
    const categories = await this.categoryRepository.findAllForTree();
    return buildCategoryTree(categories);
  }
}

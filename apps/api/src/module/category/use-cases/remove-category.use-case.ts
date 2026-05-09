import { Injectable } from '@nestjs/common';
import { BadRequestError } from 'app/common/response';
import { CategoryRepository } from '../repository/category.repository';
import { CategoryBusinessRules } from './category-business-rules';

@Injectable()
export class RemoveCategoryUseCase {
  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly categoryBusinessRules: CategoryBusinessRules,
  ) {}

  async execute(id: string): Promise<void> {
    const category =
      await this.categoryBusinessRules.ensureActiveCategoryExists(id);

    const productCount = await this.categoryRepository.countProducts(id);
    if (productCount > 0) {
      throw new BadRequestError(
        'Cannot delete category that contains products. Please move or delete products first.',
      );
    }

    const subCount = await this.categoryRepository.countChildren(id);
    if (subCount > 0) {
      throw new BadRequestError(
        'Cannot delete category that has subcategories. Please delete or move subcategories first.',
      );
    }

    const timestamp = Date.now();
    await this.categoryRepository.update(id, {
      is_deleted: true,
      deleted_at: new Date(),
      name: `${category.name}_deleted_${timestamp}`,
      slug: `${category.slug}-deleted-${timestamp}`,
    });
  }
}

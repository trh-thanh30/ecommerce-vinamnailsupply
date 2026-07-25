import { Injectable } from '@nestjs/common';
import { asset_type } from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import { AssetsService } from 'app/module/assets/assets.service';
import { CategoryRepository } from '../repository/category.repository';
import { CategoryBusinessRules } from './category-business-rules';

@Injectable()
export class HardDeleteCategoryUseCase {
  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly categoryBusinessRules: CategoryBusinessRules,
    private readonly assetsService: AssetsService,
  ) {}

  async execute(id: string): Promise<void> {
    const category =
      await this.categoryBusinessRules.ensureActiveCategoryExists(id);

    const productCount = await this.categoryRepository.countAllProducts(id);
    if (productCount > 0) {
      throw new BadRequestError(
        'Cannot delete category that contains products. Please move or delete products first.',
      );
    }

    const subCount = await this.categoryRepository.countAllChildren(id);
    if (subCount > 0) {
      throw new BadRequestError(
        'Cannot delete category that has subcategories. Please delete or move subcategories first.',
      );
    }

    await this.categoryRepository.hardDelete(id);

    if (category.image_url) {
      await this.assetsService.deleteAssetByUrl(category.image_url, {
        types: [asset_type.IMAGE, asset_type.THUMBNAIL],
      });
    }
  }
}

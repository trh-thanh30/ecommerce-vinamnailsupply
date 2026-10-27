import { Injectable } from '@nestjs/common';
import { asset_type } from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import { AssetsService } from 'app/module/assets/assets.service';
import { HardDeleteProductUseCase } from 'app/module/product/use-cases/hard-delete-product.use-case';
import { CategoryRepository } from '../repositories/category.repository';
import { CategoryBusinessRules } from './category-business-rules';

@Injectable()
export class HardDeleteCategoryUseCase {
  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly categoryBusinessRules: CategoryBusinessRules,
    private readonly assetsService: AssetsService,
    private readonly hardDeleteProductUseCase: HardDeleteProductUseCase,
  ) {}

  async execute(id: string): Promise<void> {
    const category =
      await this.categoryBusinessRules.ensureActiveCategoryExists(id);

    const subCount = await this.categoryRepository.countAllChildren(id);
    if (subCount > 0) {
      throw new BadRequestError(
        'Cannot delete category that has subcategories. Please delete or move subcategories first.',
      );
    }

    const products = await this.categoryRepository.findAllProductIds(id);
    await this.hardDeleteProductUseCase.executeMany(
      products.map((product) => product.id),
    );

    await this.categoryRepository.hardDelete(id);

    if (category.image_url) {
      await this.assetsService.deleteAssetByUrl(category.image_url, {
        types: [asset_type.IMAGE, asset_type.THUMBNAIL],
      });
    }
  }
}

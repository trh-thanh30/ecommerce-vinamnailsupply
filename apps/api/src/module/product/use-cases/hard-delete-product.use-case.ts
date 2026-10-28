import { Injectable } from '@nestjs/common';
import { asset_type } from '@prisma/client';
import { NotFoundError } from 'app/common/response';
import { AssetsService } from 'app/module/assets/assets.service';
import { ProductRepository } from '../repositories/product.repository';

@Injectable()
export class HardDeleteProductUseCase {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly assetsService: AssetsService,
  ) {}

  async execute(id: string): Promise<void> {
    const product = await this.productRepository.findHardDeleteContext(id);
    if (!product) {
      throw new NotFoundError('Product not found');
    }

    await this.productRepository.transaction((tx) =>
      this.productRepository.hardDelete(id, tx),
    );

    const imageUrls = [
      ...product.images,
      ...product.variants.map((variant) => variant.image_url),
      ...product.reviews.flatMap((review) => review.images),
    ].filter((url): url is string => Boolean(url?.trim()));

    await Promise.all(
      Array.from(new Set(imageUrls)).map((url) =>
        this.assetsService.deleteAssetByUrl(url, {
          types: [asset_type.IMAGE, asset_type.THUMBNAIL],
        }),
      ),
    );
  }

  async executeMany(ids: string[]): Promise<number> {
    for (const id of ids) {
      await this.execute(id);
    }

    return ids.length;
  }
}

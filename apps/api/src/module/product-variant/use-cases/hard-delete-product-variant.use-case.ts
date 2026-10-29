import { Injectable, NotFoundException } from '@nestjs/common';
import { asset_type } from '@prisma/client';
import { AssetsService } from 'app/module/assets/assets.service';
import { ProductVariantRepository } from '../repositories/product-variant.repository';

@Injectable()
export class HardDeleteProductVariantUseCase {
  constructor(
    private readonly productVariantRepository: ProductVariantRepository,
    private readonly assetsService: AssetsService,
  ) {}

  async execute(id: string): Promise<void> {
    const variant = await this.productVariantRepository.findOne(id);
    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    await this.productVariantRepository.transaction((tx) =>
      this.productVariantRepository.hardDelete(id, tx),
    );

    if (variant.image_url) {
      await this.assetsService.deleteAssetByUrl(variant.image_url, {
        types: [asset_type.IMAGE, asset_type.THUMBNAIL],
      });
    }
  }
}

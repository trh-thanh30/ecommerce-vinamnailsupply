import { Injectable } from '@nestjs/common';
import { User, asset_type } from '@prisma/client';
import { AssetsService } from 'app/module/assets/assets.service';
import { AssetAccessTypeDto } from 'app/module/assets/dto/upload-asset.dto';

@Injectable()
export class ReviewAssetService {
  constructor(private readonly assetsService: AssetsService) {}

  enrichReviewImages<T extends { review_images: { asset: any }[] }>(review: T) {
    return {
      ...review,
      review_images: review.review_images.map((reviewImage) => ({
        ...reviewImage,
        asset: this.assetsService.enrichAssetUrl(reviewImage.asset),
      })),
    };
  }

  async resolveReviewAssets(
    user: User,
    productId: string,
    images?: string[],
    files?: Express.Multer.File[],
  ) {
    const existingAssetIds = await this.normalizeExistingAssetIds(images);
    const existingAssets = existingAssetIds.length
      ? await this.getAssetsByIds(existingAssetIds)
      : [];
    const uploadedAssets = files?.length
      ? await Promise.all(
          files.map((file) =>
            this.assetsService.uploadFile(user, file, {
              folder: 'reviews',
              entityId: productId,
              entityType: 'review',
              accessType: AssetAccessTypeDto.PUBLIC,
              type: asset_type.IMAGE,
            }),
          ),
        )
      : [];

    const mergedAssets = [...existingAssets, ...uploadedAssets];
    const deduped = new Map(mergedAssets.map((asset) => [asset.id, asset]));

    return [...deduped.values()];
  }

  private async normalizeExistingAssetIds(images?: string[]) {
    if (!images?.length) {
      return [];
    }

    const normalized = [
      ...new Set(images.map((image) => image.trim()).filter(Boolean)),
    ];
    if (!normalized.length) {
      return [];
    }

    const assets = await this.getAssetsByIds(normalized);
    return assets.map((asset) => asset.id);
  }

  private async getAssetsByIds(assetIds: string[]) {
    const assets = await Promise.all(
      assetIds.map((assetId) => this.assetsService.getAsset(assetId)),
    );

    return assets.filter((asset) => asset.type === asset_type.IMAGE);
  }
}

import { Injectable } from '@nestjs/common';
import { asset_type } from '@prisma/client';
import { AssetsService } from 'app/module/assets/assets.service';
import {
  ProductImportDraftItem,
  ProductImportIssue,
} from '../types/product-import.types';

@Injectable()
export class ConvertProductImportImagesUseCase {
  constructor(private readonly assetsService: AssetsService) {}

  async execute(item: ProductImportDraftItem) {
    const issues: ProductImportIssue[] = [];

    const images = await this.convertImageList(
      item.product.images,
      item.product.name,
      issues,
    );
    const variants: ProductImportDraftItem['variants'] = [];

    for (const variant of item.variants) {
      const image_url = variant.image_url
        ? await this.convertSingleImage(
            variant.image_url,
            `${item.product.name} / ${variant.name}`,
            issues,
          )
        : undefined;
      variants.push({
        ...variant,
        image_url,
      });
    }

    return {
      item: {
        ...item,
        product: {
          ...item.product,
          images,
        },
        variants,
      },
      issues,
    };
  }

  private async convertImageList(
    urls: string[],
    label: string,
    issues: ProductImportIssue[],
  ) {
    const converted: string[] = [];
    for (const url of urls) {
      const nextUrl = await this.convertSingleImage(url, label, issues);
      if (nextUrl) converted.push(nextUrl);
    }
    return Array.from(new Set(converted));
  }

  private async convertSingleImage(
    url: string,
    label: string,
    issues: ProductImportIssue[],
  ) {
    const normalizedUrl = url.trim();
    if (!normalizedUrl) return undefined;
    if (!/^https?:\/\//i.test(normalizedUrl)) return normalizedUrl;
    if (this.assetsService.isManagedPublicUrl(normalizedUrl)) {
      return normalizedUrl;
    }

    try {
      const asset = await this.assetsService.uploadRemoteImage(normalizedUrl, {
        folder: 'products/imports',
        type: asset_type.IMAGE,
      });
      return asset.url;
    } catch (error) {
      issues.push({
        level: 'warning',
        code: 'image_download_failed',
        message: `Could not convert image for "${label}" to site CDN: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
        field: 'images',
      });
      return undefined;
    }
  }
}

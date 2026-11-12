import {
  PutObjectCommand,
  S3Client,
  type S3ClientConfig,
} from '@aws-sdk/client-s3';
import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { asset_access_type, asset_type } from '@prisma/client';
import { storageConfig } from 'app/config';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { createImageBlurDataUrl } from 'app/module/assets/utils/image-placeholder.utils';
import { createHash, randomUUID } from 'node:crypto';
import * as path from 'node:path';
import {
  ProductImportDraftItem,
  ProductImportIssue,
} from '../types/product-import.types';
import { ProductImportCancelledError } from './product-import-cancelled.error';

type ConvertProductImportImagesOptions = {
  shouldCancel?: () => boolean | Promise<boolean>;
};

@Injectable()
export class ConvertProductImportImagesUseCase {
  private minioClient?: S3Client;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(storageConfig.KEY)
    private readonly storage: ConfigType<typeof storageConfig>,
  ) {}

  async execute(
    item: ProductImportDraftItem,
    options: ConvertProductImportImagesOptions = {},
  ) {
    const issues: ProductImportIssue[] = [];

    const images = await this.convertImageList(
      item.product.images,
      item.product.name,
      issues,
      options,
    );
    const variants: ProductImportDraftItem['variants'] = [];

    for (const variant of item.variants) {
      await this.throwIfCancelled(options);
      const image_url = variant.image_url
        ? await this.convertSingleImage(
            variant.image_url,
            `${item.product.name} / ${variant.name}`,
            issues,
            options,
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
    options: ConvertProductImportImagesOptions,
  ) {
    const converted: string[] = [];
    for (const url of urls) {
      await this.throwIfCancelled(options);
      const nextUrl = await this.convertSingleImage(
        url,
        label,
        issues,
        options,
      );
      if (nextUrl) converted.push(nextUrl);
    }
    return Array.from(new Set(converted));
  }

  private async convertSingleImage(
    url: string,
    label: string,
    issues: ProductImportIssue[],
    options: ConvertProductImportImagesOptions,
  ) {
    await this.throwIfCancelled(options);
    const normalizedUrl = url.trim();
    if (!normalizedUrl) return undefined;
    if (!/^https?:\/\//i.test(normalizedUrl)) return normalizedUrl;
    if (this.isManagedPublicUrl(normalizedUrl)) {
      return normalizedUrl;
    }

    try {
      return await this.uploadRemoteImageToMinio(normalizedUrl);
    } catch (error) {
      issues.push({
        level: 'warning',
        code: 'image_download_failed',
        message: `Could not upload image for "${label}" to MinIO: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
        field: 'images',
      });
      return undefined;
    }
  }

  private async throwIfCancelled(options: ConvertProductImportImagesOptions) {
    if (await options.shouldCancel?.()) {
      throw new ProductImportCancelledError();
    }
  }

  private async uploadRemoteImageToMinio(imageUrl: string) {
    const existingAsset = await this.findExistingImportedAsset(imageUrl);
    if (existingAsset) return this.getPublicAssetUrl(existingAsset.path);

    const response = await fetch(imageUrl, {
      headers: {
        'User-Agent': 'ecommerce-product-import/1.0',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to download remote image (${response.status})`);
    }

    const contentType =
      response.headers.get('content-type')?.split(';')[0]?.trim() ||
      this.guessMimeType(imageUrl);

    if (!contentType.startsWith('image/')) {
      throw new Error(`Remote URL is not an image (${contentType})`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    const blurDataUrl = await createImageBlurDataUrl(buffer, contentType);
    const filename = this.importImageFileName(imageUrl, contentType);
    const objectKey = this.normalizeKey(
      `products/imports/${new Date().getFullYear()}/${filename}`,
    );

    await this.getMinioClient().send(
      new PutObjectCommand({
        Bucket: this.storage.minio.publicBucket,
        Key: objectKey,
        Body: buffer,
        ContentLength: buffer.length,
        ContentType: contentType,
      }),
    );

    const assetPath = `${this.storage.publicDirName}/${objectKey}`;
    const asset = await this.prisma.asset.create({
      data: {
        original_name: path.basename(new URL(imageUrl).pathname) || filename,
        filename,
        mime_type: contentType,
        size: buffer.length,
        path: assetPath,
        access_type: asset_access_type.PUBLIC,
        type: asset_type.IMAGE,
        folder: 'products/imports',
        metadata: {
          source_url: imageUrl,
          storage_driver: 'minio',
          minio_bucket: this.storage.minio.publicBucket,
          minio_key: objectKey,
          ...(blurDataUrl ? { blur_data_url: blurDataUrl } : {}),
        },
      },
    });

    return this.getPublicAssetUrl(asset.path);
  }

  private async findExistingImportedAsset(imageUrl: string) {
    return this.prisma.asset.findFirst({
      where: {
        type: asset_type.IMAGE,
        access_type: asset_access_type.PUBLIC,
        is_deleted: false,
        metadata: {
          path: ['source_url'],
          equals: imageUrl,
        },
      },
      select: {
        path: true,
      },
    });
  }

  private minioClientConfig(): S3ClientConfig {
    const { endpoint, port, useSsl, region, accessKey, secretKey } =
      this.storage.minio;

    if (!accessKey || !secretKey) {
      throw new Error(
        'MINIO_ACCESS_KEY and MINIO_SECRET_KEY are required to import product images',
      );
    }

    return {
      region,
      endpoint: `${useSsl ? 'https' : 'http'}://${endpoint}:${port}`,
      forcePathStyle: true,
      credentials: {
        accessKeyId: accessKey,
        secretAccessKey: secretKey,
      },
    };
  }

  private getMinioClient() {
    this.minioClient ??= new S3Client(this.minioClientConfig());
    return this.minioClient;
  }

  private isManagedPublicUrl(url: string) {
    return url.trim().startsWith(`${this.storage.cdnUrl}/`);
  }

  private getPublicAssetUrl(assetPath: string) {
    const normalizedPath = assetPath.trim().replace(/\\/g, '/');
    const cleanPath = normalizedPath.startsWith(
      `${this.storage.publicDirName}/`,
    )
      ? normalizedPath.slice(this.storage.publicDirName.length + 1)
      : normalizedPath;
    return `${this.storage.cdnUrl}/${cleanPath}`;
  }

  private importImageFileName(imageUrl: string, contentType: string) {
    const url = new URL(imageUrl);
    const basename = path.basename(url.pathname);
    const ext =
      path.extname(basename) || this.extensionFromMimeType(contentType);
    const rawName = path.basename(basename, path.extname(basename)) || 'image';
    const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
    const hash = createHash('sha1').update(imageUrl).digest('hex').slice(0, 12);
    return `${Date.now()}_${hash}_${randomUUID()}_${safeName}${ext}`;
  }

  private guessMimeType(url: string) {
    const ext = path.extname(new URL(url).pathname).toLowerCase();
    switch (ext) {
      case '.jpg':
      case '.jpeg':
        return 'image/jpeg';
      case '.png':
        return 'image/png';
      case '.gif':
        return 'image/gif';
      case '.webp':
        return 'image/webp';
      case '.svg':
        return 'image/svg+xml';
      default:
        return 'image/jpeg';
    }
  }

  private extensionFromMimeType(mimeType: string) {
    switch (mimeType) {
      case 'image/jpeg':
        return '.jpg';
      case 'image/png':
        return '.png';
      case 'image/gif':
        return '.gif';
      case 'image/webp':
        return '.webp';
      case 'image/svg+xml':
        return '.svg';
      default:
        return '.jpg';
    }
  }

  private normalizeKey(value: string) {
    return value.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  }
}

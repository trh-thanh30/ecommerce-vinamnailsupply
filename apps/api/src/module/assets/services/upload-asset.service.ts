import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Prisma, asset_access_type, asset_type } from '@prisma/client';
import { storageConfig } from 'app/config';
import { randomUUID } from 'node:crypto';
import * as path from 'path';
import { createImageBlurDataUrl } from '../utils/image-placeholder.utils';
import { FileValidatorService } from './file-validator.service';
import type { IStorageService } from './storage.interface';

export interface UploadResult {
  originalName: string;
  filename: string;
  path: string;
  size: number;
  mimeType: string;
  type: asset_type;
  metadata: Prisma.InputJsonObject;
}

@Injectable()
export class UploadAssetService {
  private readonly logger = new Logger(UploadAssetService.name);
  private readonly cdnUrl: string;

  constructor(
    @Inject('IStorageService') private readonly storage: IStorageService,
    private readonly fileValidator: FileValidatorService,
    @Inject(storageConfig.KEY)
    private readonly config: ConfigType<typeof storageConfig>,
  ) {
    this.cdnUrl = this.config.cdnUrl;
  }

  /**
   * Validate and save file to storage
   */
  async upload(
    file: Express.Multer.File,
    options: {
      folder?: string;
      accessType?: asset_access_type;
    } = {},
  ): Promise<UploadResult> {
    // 1. Validate File
    this.fileValidator.validateFile(file);

    const { folder, accessType = asset_access_type.PUBLIC } = options;

    const now = new Date();
    const year = now.getFullYear().toString();
    const month = (now.getMonth() + 1).toString().padStart(2, '0');

    // Organize by year/month/folder
    const folderPath = folder
      ? `${year}/${month}/${folder}`
      : `${year}/${month}`;
    const fileExt = path.extname(file.originalname);
    const uniqueName = `${Date.now()}_${randomUUID()}${fileExt}`;

    // 2. Save to Storage
    const { path: relativePath, size } = await this.storage.save(
      file,
      folderPath,
      uniqueName,
      accessType,
    );
    const blurDataUrl = await createImageBlurDataUrl(
      file.buffer,
      file.mimetype,
    );

    return {
      originalName: file.originalname,
      filename: uniqueName,
      path: relativePath,
      size: size,
      mimeType: file.mimetype,
      type: this.determineAssetType(file.mimetype),
      metadata: blurDataUrl ? { blur_data_url: blurDataUrl } : {},
    };
  }

  /**
   * Delete file from storage
   */
  async delete(filePath: string): Promise<void> {
    try {
      await this.storage.delete(filePath);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unknown storage error';
      this.logger.warn(
        `Failed to delete file on storage at ${filePath}: ${message}`,
      );
      throw error;
    }
  }

  public determineAssetType(mime: string): asset_type {
    if (mime.startsWith('image/')) return asset_type.IMAGE;
    if (mime.startsWith('video/')) return asset_type.VIDEO;
    if (mime.startsWith('audio/')) return asset_type.AUDIO;
    if (mime === 'application/pdf' || mime.includes('document'))
      return asset_type.DOCUMENT;
    return asset_type.OTHER;
  }

  /**
   * Resolve full URL for an asset/media path
   */
  public getFullUrl(
    filePath: string,
    accessType: asset_access_type = asset_access_type.PUBLIC,
    id?: string,
  ): string {
    if (accessType === asset_access_type.PUBLIC) {
      const normalizedPath = filePath.trim().replace(/\\/g, '/');
      const cleanPath = normalizedPath.startsWith('public/')
        ? normalizedPath.replace(/^public\//, '')
        : normalizedPath;
      return `${this.cdnUrl}/${cleanPath}`;
    }

    // For private files, return API direct link if ID is provided
    return id ? `/api/v1/assets/private/${id}/stream` : filePath;
  }

  public isPublicCdnUrl(url: string): boolean {
    const normalized = url.trim();
    return Boolean(normalized) && normalized.startsWith(`${this.cdnUrl}/`);
  }

  public getPublicPathCandidates(url: string): string[] {
    const normalizedUrl = url.trim();
    if (!normalizedUrl) return [];
    if (!this.isPublicCdnUrl(normalizedUrl)) return [normalizedUrl];

    const relativePath = normalizedUrl
      .slice(this.cdnUrl.length)
      .replace(/^\/+/, '');
    return [relativePath, `public/${relativePath}`];
  }
}

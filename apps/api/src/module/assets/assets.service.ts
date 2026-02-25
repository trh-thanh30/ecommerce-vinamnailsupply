import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import {
  Asset,
  asset_access_type,
  asset_type,
  User,
  user_role,
} from '@prisma/client';
import { storageConfig } from 'app/config';
import { PrismaService } from 'app/database/prisma/prisma.service';
import * as path from 'path';
import { Readable } from 'stream';
import { v4 as uuidv4 } from 'uuid';
import { AssetWithUrl } from './dto/asset-response.dto';
import { ListAssetsDto } from './dto/list-assets.dto';
import { UploadAssetDto } from './dto/upload-asset.dto';
import { FileValidatorService } from './services/file-validator.service';
import type { IStorageService } from './services/storage.interface';

@Injectable()
export class AssetsService {
  private readonly logger = new Logger(AssetsService.name);
  private readonly cdnUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    @Inject('IStorageService') private readonly storage: IStorageService,
    private readonly fileValidator: FileValidatorService,
    @Inject(storageConfig.KEY)
    private readonly config: ConfigType<typeof storageConfig>,
  ) {
    this.cdnUrl = this.config.cdnUrl;
  }

  /**
   * Upload a file and save metadata to DB
   */
  async uploadFile(
    user: User,
    file: Express.Multer.File,
    dto: UploadAssetDto,
  ): Promise<AssetWithUrl> {
    // 1. Validate File
    this.fileValidator.validateFile(file);

    // 2. Process Upload
    return this.processUpload(user, file, dto);
  }

  /**
   * Internal common upload logic
   */
  private async processUpload(
    user: User | null,
    file: Express.Multer.File,
    dto: UploadAssetDto,
  ): Promise<AssetWithUrl> {
    const now = new Date();
    const year = now.getFullYear().toString();
    const month = (now.getMonth() + 1).toString().padStart(2, '0');

    // Organize by year/month/folder
    const folderPath = dto.folder
      ? `${year}/${month}/${dto.folder}`
      : `${year}/${month}`;
    const fileExt = path.extname(file.originalname);
    const uniqueName = `${Date.now()}_${uuidv4()}${fileExt}`;

    // 3. Save to Storage
    const { path: relativePath, size } = await this.storage.save(
      file,
      folderPath,
      uniqueName,
      dto.accessType || asset_access_type.PUBLIC,
    );

    // 4. Save to Database
    const asset = await this.prisma.asset.create({
      data: {
        original_name: file.originalname,
        filename: uniqueName,
        mime_type: file.mimetype,
        size: size,
        path: relativePath,
        access_type: dto.accessType || asset_access_type.PUBLIC,
        type: this.determineAssetType(file.mimetype),
        uploaded_by_id: user?.id || null,
        folder: dto.folder || null,
        metadata: {}, // Can extract more metadata here if needed (e.g. image dims)
        links:
          dto.entityId && dto.entityType
            ? {
                create: {
                  entity_id: dto.entityId,
                  entity_type: dto.entityType,
                },
              }
            : undefined,
      },
    });

    return this.enrichAssetUrl(asset);
  }

  /**
   * Get asset by ID
   */
  async getAsset(id: string): Promise<AssetWithUrl> {
    const asset = await this.prisma.asset.findUnique({
      where: { id },
    });

    if (!asset || asset.is_deleted) {
      throw new NotFoundException('Asset not found');
    }

    return this.enrichAssetUrl(asset);
  }

  /**
   * List assets (for Admin)
   */
  async listAssets(dto: ListAssetsDto) {
    const {
      page = 1,
      limit = 10,
      uploadedById,
      type,
      accessType,
      folder,
    } = dto;
    const skip = (page - 1) * limit;

    const where = {
      is_deleted: false,
      uploaded_by_id: uploadedById,
      type,
      access_type: accessType,
      folder: folder ? { contains: folder } : undefined,
    };

    const [items, total] = await Promise.all([
      this.prisma.asset.findMany({
        where,
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.asset.count({ where }),
    ]);

    return {
      items: items.map((asset) => this.enrichAssetUrl(asset)),
      total,
      page,
      limit,
    };
  }

  /**
   * Delete asset (Soft Delete)
   */
  async deleteAsset(id: string, user: User): Promise<void> {
    const asset = await this.prisma.asset.findUnique({ where: { id } });

    if (!asset || asset.is_deleted) {
      throw new NotFoundException('Asset not found');
    }

    // Permission check: Owner or Admin
    if (asset.uploaded_by_id !== user.id && user.role !== 'ADMIN') {
      throw new ForbiddenException(
        'You do not have permission to delete this asset',
      );
    }

    // 1. Delete from storage
    try {
      await this.storage.delete(asset.path);
    } catch (error) {
      this.logger.warn(
        `Failed to delete file on disk for asset ${id}: ${error.message}`,
      );
    }

    // 2. Mark as deleted in DB (Soft delete or hard delete? Plan says soft delete in field but actually calls storage.delete)
    // Given storage.delete is called, we can hard delete or keep as soft delete for audit.
    // Spec says "Xóa file (soft delete)" but usually storage delete is hard.
    // We'll hard delete from DB too if storage delete succeeded, OR just mark is_deleted.
    await this.prisma.asset.update({
      where: { id },
      data: { is_deleted: true },
    });
  }

  /**
   * Get download stream for private assets
   */
  async getDownloadStream(
    id: string,
    user: User,
  ): Promise<{ stream: Readable; asset: Asset }> {
    const asset = await this.prisma.asset.findUnique({ where: { id } });

    if (!asset || asset.is_deleted) {
      throw new NotFoundException('Asset not found');
    }

    // Private check: Owner or Admin
    if (asset.access_type === asset_access_type.PRIVATE) {
      if (asset.uploaded_by_id !== user.id && user.role !== user_role.ADMIN) {
        throw new ForbiddenException(
          'You do not have permission to access this asset',
        );
      }
    }

    const stream = await this.storage.getStream(asset.path);
    return { stream, asset };
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  private determineAssetType(mime: string): asset_type {
    if (mime.startsWith('image/')) return asset_type.IMAGE;
    if (mime.startsWith('video/')) return asset_type.VIDEO;
    if (mime.startsWith('audio/')) return asset_type.AUDIO;
    if (mime === 'application/pdf' || mime.includes('document'))
      return asset_type.DOCUMENT;
    return asset_type.OTHER;
  }

  /**
   * Enrich asset with resolved URL
   */
  public enrichAssetUrl(asset: Asset): AssetWithUrl {
    let url: string;
    if (asset.access_type === asset_access_type.PUBLIC) {
      // CDN root handles the "public/" prefix stripping if needed,
      // but here we assume cdnUrl + asset.path
      const cleanPath = asset.path.startsWith('public/')
        ? asset.path.replace('public/', '')
        : asset.path;
      url = `${this.cdnUrl}/${cleanPath}`;
    } else {
      // Return API direct link for private files
      url = `/api/v1/assets/private/${asset.id}/stream`;
    }
    return {
      ...asset,
      url,
      metadata: asset.metadata as Record<string, unknown>,
    };
  }
}

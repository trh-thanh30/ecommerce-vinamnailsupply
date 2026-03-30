import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { storageConfig } from 'app/config';
import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';
import type { IStorageService, SaveResult } from './storage.interface';
import axios from 'axios';

@Injectable()
export class CloudinaryStorageService implements IStorageService {
  private readonly logger = new Logger(CloudinaryStorageService.name);

  constructor(
    @Inject(storageConfig.KEY)
    private readonly config: ConfigType<typeof storageConfig>,
  ) {
    const cloudName = String(config.cloudinaryCloudName ?? '');
    const apiKey = String(config.cloudinaryApiKey ?? '');
    const apiSecret = String(config.cloudinaryApiSecret ?? '');

    if (!cloudName || !apiKey || !apiSecret) {
      throw new Error('Cloudinary credentials are not properly configured');
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
    });

    this.logger.log('Cloudinary Storage Service initialized');
  }

  async save(
    file: Express.Multer.File,
    folder: string,
    filename: string, // we use filename to optionally derive public_id, or just use it mapping
    accessType: 'PUBLIC' | 'PRIVATE' | 'TEMP',
  ): Promise<SaveResult> {
    return new Promise((resolve, reject) => {
      // Build folder path in Cloudinary: e.g. "ecommerce/public/2024/01/folder"
      const prefix = accessType.toLowerCase();
      const cloudinaryFolder = `ecommerce/${prefix}/${folder}`;

      // Extract filename without extension to use as public_id
      const nameWithoutExt =
        filename.substring(0, filename.lastIndexOf('.')) || filename;

      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: cloudinaryFolder,
          public_id: nameWithoutExt,
          resource_type: 'auto', // Auto-detect image, video, raw
        },
        (error, result) => {
          if (error) {
            this.logger.error(
              `Cloudinary upload failed: ${error.message || 'Unknown error'}`,
            );
            return reject(
              new Error(error.message || 'Cloudinary upload failed'),
            );
          }
          if (!result) {
            this.logger.error('Cloudinary upload failed with no result');
            return reject(new Error('Cloudinary upload failed with no result'));
          }

          this.logger.debug(
            `Saved file to Cloudinary: ${result.public_id} (${result.bytes} bytes)`,
          );
          resolve({
            path: result.public_id, // Store public_id as path
            size: result.bytes,
          });
        },
      );

      // Write file buffer to stream
      uploadStream.end(file.buffer);
    });
  }

  async delete(relativePath: string): Promise<void> {
    try {
      // relativePath is the public_id for Cloudinary
      const result = await cloudinary.uploader.destroy(relativePath);
      this.logger.debug(
        `Deleted file from Cloudinary: ${relativePath}, result: ${JSON.stringify(result)}`,
      );
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `Failed to delete file from Cloudinary: ${relativePath}, error: ${errorMessage}`,
      );
    }
  }

  async getStream(relativePath: string): Promise<Readable> {
    try {
      // For Cloudinary, relativePath is public_id
      const url = cloudinary.url(relativePath, { secure: true });
      const response = await axios({
        method: 'get',
        url: url,
        responseType: 'stream',
      });
      return response.data as unknown as Readable;
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to get stream from Cloudinary: ${relativePath}, error: ${errorMessage}`,
      );
      throw new NotFoundException(
        `File not found or could not be streamed: ${relativePath}`,
      );
    }
  }
}

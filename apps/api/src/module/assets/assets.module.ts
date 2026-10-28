import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import type { ConfigType } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { storageConfig } from 'app/config';
import { memoryStorage } from 'multer';
import { PrismaService } from '../../database/prisma/prisma.service';
import { AuthTokenService } from '../auth/services/auth-token.service';
import { AssetsController } from './assets.controller';
import { AssetsService } from './assets.service';
import { FileValidatorService } from './services/file-validator.service';
import { LocalStorageService } from './services/local-storage.service';
import { MinioStorageService } from './services/minio-storage.service';
import { TemporaryStorageService } from './services/temporary-storage.service';
import { UploadAssetService } from './services/upload-asset.service';

@Module({
  imports: [
    ConfigModule.forFeature(storageConfig),
    MulterModule.register({
      storage: memoryStorage(),
    }),
  ],
  controllers: [AssetsController],
  providers: [
    PrismaService,
    AuthTokenService,
    AssetsService,
    UploadAssetService,
    TemporaryStorageService,
    FileValidatorService,
    {
      provide: 'IStorageService',
      inject: [storageConfig.KEY],
      useFactory: (config: ConfigType<typeof storageConfig>) =>
        config.driver === 'minio'
          ? new MinioStorageService(config)
          : new LocalStorageService(config),
    },
  ],
  exports: [AssetsService, UploadAssetService, TemporaryStorageService],
})
export class AssetsModule {}

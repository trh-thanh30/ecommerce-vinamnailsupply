import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { PrismaService } from '../../database/prisma/prisma.service';
import { AuthTokenService } from '../auth/service/auth-token.service';
import { AssetsController } from './assets.controller';
import { AssetsService } from './assets.service';
import { FileValidatorService } from './services/file-validator.service';
import { LocalStorageService } from './services/local-storage.service';
import { CloudinaryStorageService } from './services/cloudinary-storage.service';
import { UploadAssetService } from './services/upload-asset.service';
import { ConfigService } from '@nestjs/config';

@Module({
  imports: [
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
    FileValidatorService,
    {
      provide: 'IStorageService',
      inject: [ConfigService, LocalStorageService, CloudinaryStorageService],
      useFactory: (
        configService: ConfigService,
        local: LocalStorageService,
        cloudinaryStore: CloudinaryStorageService,
      ) => {
        const driver = configService.get<string>('storage.driver');
        return driver === 'cloudinary' ? cloudinaryStore : local;
      },
    },
    LocalStorageService,
    CloudinaryStorageService,
  ],
  exports: [AssetsService, UploadAssetService],
})
export class AssetsModule {}

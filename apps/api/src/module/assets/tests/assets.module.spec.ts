jest.mock('uuid', () => ({
  v4: () => 'mock-uuid',
}));

import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { storageConfig } from 'app/config';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AuthTokenService } from 'app/module/auth/services/auth-token.service';
import { AssetsModule } from '../assets.module';
import { AssetsService } from '../assets.service';
import { UploadAssetService } from '../services/upload-asset.service';

describe('AssetsModule wiring', () => {
  it('resolves upload services with storage config in an isolated module context', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [storageConfig],
        }),
        AssetsModule,
      ],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(AuthTokenService)
      .useValue({})
      .overrideProvider('IStorageService')
      .useValue({
        save: jest.fn(),
        delete: jest.fn(),
        getStream: jest.fn(),
      })
      .compile();

    expect(moduleRef.get(AssetsService)).toBeInstanceOf(AssetsService);
    expect(moduleRef.get(UploadAssetService)).toBeInstanceOf(
      UploadAssetService,
    );

    await moduleRef.close();
  });
});

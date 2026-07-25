jest.mock('uuid', () => ({
  v4: () => 'mock-uuid',
}));

import { ForbiddenException } from '@nestjs/common';
import { AssetsService } from '../assets.service';

describe('AssetsService hard delete', () => {
  const asset = {
    id: 'asset-1',
    uploaded_by_id: 'owner-1',
    path: 'public/products/image.jpg',
  };

  it('deletes storage and the asset record', async () => {
    const prisma = {
      asset: {
        findUnique: jest.fn().mockResolvedValue(asset),
        delete: jest.fn().mockResolvedValue(asset),
      },
    } as any;
    const uploadAssetService = {
      delete: jest.fn().mockResolvedValue(undefined),
    } as any;
    const service = new AssetsService(prisma, uploadAssetService);

    await service.hardDeleteAsset('asset-1', {
      id: 'owner-1',
      role: 'USER',
    } as any);

    expect(uploadAssetService.delete).toHaveBeenCalledWith(asset.path);
    expect(prisma.asset.delete).toHaveBeenCalledWith({
      where: { id: 'asset-1' },
    });
  });

  it('keeps owner/admin permission checks', async () => {
    const prisma = {
      asset: {
        findUnique: jest.fn().mockResolvedValue(asset),
        delete: jest.fn(),
      },
    } as any;
    const uploadAssetService = { delete: jest.fn() } as any;
    const service = new AssetsService(prisma, uploadAssetService);

    await expect(
      service.hardDeleteAsset('asset-1', {
        id: 'other-user',
        role: 'USER',
      } as any),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.asset.delete).not.toHaveBeenCalled();
  });

  it('hard deletes a legacy soft-deleted asset when cleaning up by URL', async () => {
    const legacyAsset = {
      ...asset,
      is_deleted: true,
      folder: 'products',
      type: 'IMAGE',
    };
    const prisma = {
      asset: {
        findMany: jest.fn().mockResolvedValue([legacyAsset]),
        delete: jest.fn().mockResolvedValue(legacyAsset),
      },
    } as any;
    const uploadAssetService = {
      delete: jest.fn().mockResolvedValue(undefined),
      getFullUrl: jest.fn().mockReturnValue('https://cdn.test/image.jpg'),
    } as any;
    const service = new AssetsService(prisma, uploadAssetService);

    await service.deleteAssetByUrl(asset.path);

    expect(prisma.asset.findMany).toHaveBeenCalledWith({
      where: {
        folder: undefined,
        type: undefined,
      },
    });
    expect(uploadAssetService.delete).toHaveBeenCalledWith(asset.path);
    expect(prisma.asset.delete).toHaveBeenCalledWith({
      where: { id: asset.id },
    });
  });
});

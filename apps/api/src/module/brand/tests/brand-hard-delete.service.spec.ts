jest.mock('uuid', () => ({
  v4: () => 'mock-uuid',
}));

import { BrandService } from '../brand.service';

describe('BrandService hard delete', () => {
  it('deletes the brand before cleaning up its managed logo', async () => {
    const prisma = {
      brand: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'brand-1',
          logo_url: 'https://cdn.test/brand.jpg',
          _count: { products: 0 },
        }),
        delete: jest.fn().mockResolvedValue({ id: 'brand-1' }),
      },
    } as any;
    const assetsService = {
      deleteAssetByUrl: jest.fn().mockResolvedValue(undefined),
    } as any;
    const service = new BrandService(prisma, {} as any, assetsService);

    await service.remove('brand-1');

    expect(prisma.brand.delete).toHaveBeenCalledWith({
      where: { id: 'brand-1' },
    });
    expect(assetsService.deleteAssetByUrl).toHaveBeenCalledWith(
      'https://cdn.test/brand.jpg',
      expect.any(Object),
    );
  });
});

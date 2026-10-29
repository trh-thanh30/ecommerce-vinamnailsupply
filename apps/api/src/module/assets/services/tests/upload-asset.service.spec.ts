jest.mock('uuid', () => ({
  v4: () => 'mock-uuid',
}));

import { UploadAssetService } from '../upload-asset.service';

describe('UploadAssetService deletion', () => {
  it('propagates storage deletion failures so DB metadata can be retained', async () => {
    const storageError = new Error('MinIO unavailable');
    const storage = {
      delete: jest.fn().mockRejectedValue(storageError),
    } as any;
    const service = new UploadAssetService(
      storage,
      {} as any,
      { cdnUrl: 'https://cdn.test' } as any,
    );

    await expect(service.delete('public/products/image.jpg')).rejects.toBe(
      storageError,
    );
  });
});

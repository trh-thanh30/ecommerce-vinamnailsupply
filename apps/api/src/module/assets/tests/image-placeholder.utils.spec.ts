import { createImageBlurDataUrl } from '../utils/image-placeholder.utils';

describe('createImageBlurDataUrl', () => {
  it('creates a compact webp data URL for raster images', async () => {
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nWQAAAAASUVORK5CYII=',
      'base64',
    );

    await expect(createImageBlurDataUrl(png, 'image/png')).resolves.toMatch(
      /^data:image\/webp;base64,/,
    );
  });

  it('skips vector and non-image files', async () => {
    await expect(
      createImageBlurDataUrl(Buffer.from('<svg/>'), 'image/svg+xml'),
    ).resolves.toBeUndefined();
    await expect(
      createImageBlurDataUrl(Buffer.from('text'), 'text/plain'),
    ).resolves.toBeUndefined();
  });
});

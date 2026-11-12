import sharp from 'sharp';
import { createImageBlurDataUrl } from '../utils/image-placeholder.utils';

describe('createImageBlurDataUrl', () => {
  it('creates a compact webp data URL for raster images', async () => {
    const png = await sharp({
      create: {
        width: 2,
        height: 2,
        channels: 4,
        background: { r: 244, g: 244, b: 245, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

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

import sharp from 'sharp';

const BLUR_PLACEHOLDER_SIZE = 12;

export async function createImageBlurDataUrl(
  buffer: Buffer,
  mimeType: string,
): Promise<string | undefined> {
  if (!mimeType.startsWith('image/') || mimeType === 'image/svg+xml') {
    return undefined;
  }

  try {
    const placeholder = await sharp(buffer, { animated: false })
      .rotate()
      .resize({
        width: BLUR_PLACEHOLDER_SIZE,
        height: BLUR_PLACEHOLDER_SIZE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 35 })
      .toBuffer();

    return `data:image/webp;base64,${placeholder.toString('base64')}`;
  } catch {
    return undefined;
  }
}

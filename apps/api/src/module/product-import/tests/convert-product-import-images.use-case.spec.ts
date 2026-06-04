const minioSend = jest.fn();

jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({
    send: minioSend,
  })),
  PutObjectCommand: jest.fn().mockImplementation((input) => ({
    input,
  })),
}));

import { ConvertProductImportImagesUseCase } from '../use-cases/convert-product-import-images.use-case';

function storageConfig() {
  return {
    cdnUrl: 'http://localhost:3000/cdn',
    publicDirName: 'public',
    minio: {
      endpoint: 'minio',
      port: 9000,
      useSsl: false,
      region: 'us-east-1',
      accessKey: 'minioadmin',
      secretKey: 'minioadmin',
      publicBucket: 'ecommerce-public',
    },
  } as any;
}

function draftItem() {
  return {
    key: 'item-1',
    product: {
      name: 'Product',
      images: [
        'https://remote.test/image-a.jpg',
        'http://localhost:3000/cdn/products/existing.jpg',
      ],
      tags: [],
    },
    variants: [
      {
        key: 'variant-1',
        name: 'Variant',
        image_url: 'https://remote.test/variant.jpg',
        attributes: {},
        is_active: true,
      },
    ],
  } as any;
}

function buildUseCase() {
  const prisma = {
    asset: {
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'asset-id',
          path: data.path,
        }),
      ),
    },
  };

  return {
    useCase: new ConvertProductImportImagesUseCase(
      prisma as any,
      storageConfig(),
    ),
    prisma,
  };
}

function mockImageFetch() {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    headers: {
      get: (name: string) => (name === 'content-type' ? 'image/jpeg' : null),
    },
    arrayBuffer: () => Promise.resolve(Buffer.from('image').buffer),
  }) as any;
}

describe('ConvertProductImportImagesUseCase', () => {
  beforeEach(() => {
    minioSend.mockResolvedValue({});
    mockImageFetch();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('uploads remote product and variant images directly to MinIO', async () => {
    const { useCase, prisma } = buildUseCase();

    const result = await useCase.execute(draftItem());

    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(minioSend).toHaveBeenCalledTimes(2);
    expect(prisma.asset.create).toHaveBeenCalledTimes(2);
    expect(result.item.product.images[0]).toContain(
      'http://localhost:3000/cdn/products/imports/',
    );
    expect(result.item.product.images[1]).toBe(
      'http://localhost:3000/cdn/products/existing.jpg',
    );
    expect(result.item.variants[0].image_url).toContain(
      'http://localhost:3000/cdn/products/imports/',
    );
    expect(result.issues).toEqual([]);
  });

  it('reuses already managed CDN URLs without uploading to MinIO', async () => {
    const { useCase } = buildUseCase();

    const result = await useCase.execute({
      ...draftItem(),
      product: {
        ...draftItem().product,
        images: ['http://localhost:3000/cdn/products/existing.jpg'],
      },
      variants: [],
    });

    expect(global.fetch).not.toHaveBeenCalled();
    expect(minioSend).not.toHaveBeenCalled();
    expect(result.item.product.images).toEqual([
      'http://localhost:3000/cdn/products/existing.jpg',
    ]);
  });

  it('drops failed remote images and records warning issues', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 404,
      headers: { get: jest.fn() },
    }) as any;
    const { useCase } = buildUseCase();

    const result = await useCase.execute(draftItem());

    expect(result.item.product.images).toEqual([
      'http://localhost:3000/cdn/products/existing.jpg',
    ]);
    expect(result.item.variants[0].image_url).toBeUndefined();
    expect(result.issues).toEqual([
      expect.objectContaining({ code: 'image_download_failed' }),
      expect.objectContaining({ code: 'image_download_failed' }),
    ]);
  });
});

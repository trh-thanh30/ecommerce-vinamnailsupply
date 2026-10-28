import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import {
  asset_access_type,
  asset_type,
  PrismaClient,
  product_status,
} from '@prisma/client';
import { createHash } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { decodeHtmlEntities } from './seed-utils';
import { getStandardTaxCategory } from './seed-tax-categories';

const publicDirName = process.env.STORAGE_PUBLIC_DIR_NAME || 'public';
const assetCdnUrl = (
  process.env.ASSET_CDN_URL || 'http://localhost:3000/cdn'
).replace(/\/$/, '');
const minioPublicBucket = process.env.MINIO_BUCKET_PUBLIC || 'ecommerce-public';

type SeedAssetUploadResult = {
  assetId: string;
  url: string;
};

function getPublicAssetUrl(assetPath: string) {
  const normalized = assetPath.replace(/\\/g, '/');
  const cleanPath = normalized.startsWith(`${publicDirName}/`)
    ? normalized.slice(publicDirName.length + 1)
    : normalized;
  return `${assetCdnUrl}/${cleanPath}`;
}

function guessMimeType(url: string) {
  const ext = path.extname(new URL(url).pathname).toLowerCase();
  switch (ext) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.gif':
      return 'image/gif';
    case '.webp':
      return 'image/webp';
    case '.svg':
      return 'image/svg+xml';
    default:
      return 'image/jpeg';
  }
}

function extensionFromMimeType(mimeType: string) {
  switch (mimeType) {
    case 'image/jpeg':
      return '.jpg';
    case 'image/png':
      return '.png';
    case 'image/gif':
      return '.gif';
    case 'image/webp':
      return '.webp';
    case 'image/svg+xml':
      return '.svg';
    default:
      return '.jpg';
  }
}

function seedImageFileName(imageUrl: string, contentType: string) {
  const url = new URL(imageUrl);
  const basename = path.basename(url.pathname);
  const ext = path.extname(basename) || extensionFromMimeType(contentType);
  const rawName = path.basename(basename, path.extname(basename)) || 'image';
  const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  const hash = createHash('sha1').update(imageUrl).digest('hex').slice(0, 12);
  return `${hash}-${safeName}${ext}`;
}

function createMinioClient() {
  const accessKey = process.env.MINIO_ACCESS_KEY;
  const secretKey = process.env.MINIO_SECRET_KEY;
  if (!accessKey || !secretKey) {
    throw new Error(
      'MINIO_ACCESS_KEY and MINIO_SECRET_KEY are required to seed product images into MinIO',
    );
  }

  const protocol = process.env.MINIO_USE_SSL === 'true' ? 'https' : 'http';
  const endpoint = process.env.MINIO_ENDPOINT || 'minio';
  const port = Number(process.env.MINIO_PORT || 9000);

  return new S3Client({
    region: process.env.MINIO_REGION || 'us-east-1',
    endpoint: `${protocol}://${endpoint}:${port}`,
    forcePathStyle: true,
    credentials: {
      accessKeyId: accessKey,
      secretAccessKey: secretKey,
    },
  });
}

let minioClient: S3Client | undefined;

async function uploadSeedImageToMinio(params: {
  buffer: Buffer;
  contentType: string;
  objectKey: string;
}) {
  minioClient ??= createMinioClient();
  await minioClient.send(
    new PutObjectCommand({
      Bucket: minioPublicBucket,
      Key: params.objectKey,
      Body: params.buffer,
      ContentLength: params.buffer.length,
      ContentType: params.contentType,
    }),
  );
  return `${publicDirName}/${params.objectKey}`;
}

async function uploadSeedImageFromUrl(
  prisma: PrismaClient,
  imageUrl: string,
): Promise<SeedAssetUploadResult> {
  const normalizedUrl = imageUrl.trim();
  const existingAsset = await prisma.asset.findFirst({
    where: {
      type: asset_type.IMAGE,
      access_type: asset_access_type.PUBLIC,
      is_deleted: false,
      metadata: {
        path: ['source_url'],
        equals: normalizedUrl,
      },
    },
  });

  if (existingAsset) {
    return {
      assetId: existingAsset.id,
      url: getPublicAssetUrl(existingAsset.path),
    };
  }

  const response = await fetch(normalizedUrl, {
    headers: {
      'User-Agent': 'ecommerce-product-seed/1.0',
    },
  });
  if (!response.ok) {
    throw new Error(`Failed to download remote image (${response.status})`);
  }

  const contentType =
    response.headers.get('content-type')?.split(';')[0]?.trim() ||
    guessMimeType(normalizedUrl);
  if (!contentType.startsWith('image/')) {
    throw new Error(`Remote URL is not an image (${contentType})`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  const filename = seedImageFileName(normalizedUrl, contentType);
  const objectKey = `product-seed/${filename}`;
  const assetPath = await uploadSeedImageToMinio({
    buffer,
    contentType,
    objectKey,
  });

  const asset = await prisma.asset.create({
    data: {
      original_name: path.basename(new URL(normalizedUrl).pathname) || filename,
      filename,
      mime_type: contentType,
      size: buffer.length,
      path: assetPath,
      access_type: asset_access_type.PUBLIC,
      type: asset_type.IMAGE,
      folder: 'product-seed',
      metadata: {
        source_url: normalizedUrl,
        storage_driver: 'minio',
        minio_bucket: minioPublicBucket,
        minio_key: objectKey,
      },
    },
  });

  return {
    assetId: asset.id,
    url: getPublicAssetUrl(asset.path),
  };
}

export interface ProductSeed {
  id: number;
  name: string;
  slug: string;
  parent: number;
  type: string;
  sku: string;
  short_description: string;
  description: string;
  prices: {
    price: string;
    regular_price: string;
    sale_price: string;
    currency_minor_unit: number;
  };
  images: Array<{ src: string }>;
  categories: Array<{ slug: string; name: string }>;
  tags: Array<{ slug: string; name: string }>;
  brands: Array<{ slug: string; name: string }>;
  is_in_stock: boolean;
}

export async function seedProductsJSON(
  prisma: PrismaClient,
  dataDir: string,
  limit: number = 50,
  offset: number = 0,
) {
  const skipImages = process.env.SEED_PRODUCTS_SKIP_IMAGES === 'true';
  const productsFilePath = path.join(dataDir, 'products.json');
  if (!fs.existsSync(productsFilePath)) {
    console.log(
      `\n⚠️ No products.json found at ${productsFilePath}. Skipping product seeding.`,
    );
    return;
  }

  console.log(`\n📦 Found products.json at ${productsFilePath}, loading...`);
  const productsContent = fs.readFileSync(productsFilePath, 'utf-8');
  const parsedProducts = JSON.parse(productsContent);
  const productsData: ProductSeed[] = Array.isArray(parsedProducts)
    ? parsedProducts
    : [parsedProducts];

  // Pre-fetch categories, tags, brands for quick lookup
  const dbCategories = await prisma.category.findMany();
  const dbTags = await prisma.tag.findMany();
  const dbBrands = await prisma.brand.findMany();

  const categoryMap = new Map(dbCategories.map((c) => [c.slug, c]));
  const tagMap = new Map(dbTags.map((t) => [t.slug, t]));
  const brandMap = new Map(dbBrands.map((b) => [b.slug, b]));
  const standardTaxCategory = await getStandardTaxCategory(prisma);

  // Ensure we have a fallback category since category_id is required
  let fallbackCategoryId = dbCategories[0]?.id;
  if (!fallbackCategoryId) {
    const defaultCat = await prisma.category.create({
      data: {
        name: 'Uncategorized',
        slug: 'uncategorized',
      },
    });
    fallbackCategoryId = defaultCat.id;
    categoryMap.set(defaultCat.slug, defaultCat);
  }

  const localNameSet = new Set<string>();
  const localSkuSet = new Set<string>();

  // Filter out variations for now, only seed parent products
  const parentProducts = productsData.filter(
    (p) => p.parent === 0 || !p.parent,
  );

  const productsToSeed = parentProducts.slice(offset, offset + limit);

  console.log(
    `🏷️ Seeding products ${offset + 1} to ${offset + productsToSeed.length} (Total parent products: ${parentProducts.length})...`,
  );
  if (skipImages) {
    console.log('⚡ Product image download and upload disabled.');
  }
  let seededCount = 0;
  for (const p of productsToSeed) {
    const decodedName = decodeHtmlEntities(p.name);
    let finalName = decodedName;
    let suffixCount = 0;

    while (true) {
      const existingByName = await prisma.product.findUnique({
        where: { name: finalName },
      });
      if (
        (existingByName && existingByName.slug !== p.slug) ||
        localNameSet.has(finalName)
      ) {
        suffixCount++;
        finalName = `${decodedName} (${suffixCount})`;
      } else {
        break;
      }
    }
    localNameSet.add(finalName);

    // Resolve Category — prefer deepest (child) category from JSON
    let categoryId: string = fallbackCategoryId;
    let categoryName: string | null = null;
    if (p.categories && p.categories.length > 0) {
      // Priority 1: Find a child category (has parent_id) from any entry
      for (const jc of p.categories) {
        const cat = categoryMap.get(jc.slug);
        if (cat && cat.parent_id !== null) {
          categoryId = cat.id;
          categoryName = cat.name;
          break;
        }
      }
      // Priority 2: Fallback to first category that exists in DB
      if (categoryId === fallbackCategoryId) {
        for (const jc of p.categories) {
          const cat = categoryMap.get(jc.slug);
          if (cat) {
            categoryId = cat.id;
            categoryName = cat.name;
            break;
          }
        }
      }
    }

    // Resolve Brand
    let brandId: string | null = null;
    let brandName: string | null = null;
    if (p.brands && p.brands.length > 0) {
      const brand = brandMap.get(p.brands[0].slug);
      if (brand) {
        brandId = brand.id;
        brandName = brand.name;
      }
    }

    // Resolve SKU uniqueness
    let finalSku = p.sku ? String(p.sku).trim() : null;
    if (finalSku === '') finalSku = null;

    if (finalSku) {
      let skuSuffix = 0;
      let checkSku = finalSku;
      while (true) {
        const existingBySku = await prisma.product.findUnique({
          where: { sku: checkSku },
        });
        if (
          (existingBySku && existingBySku.slug !== p.slug) ||
          localSkuSet.has(checkSku)
        ) {
          skuSuffix++;
          checkSku = `${finalSku}-${skuSuffix}`;
        } else {
          break;
        }
      }
      finalSku = checkSku;
      localSkuSet.add(finalSku);
    }

    // Resolve Price
    const minorUnit = p.prices?.currency_minor_unit ?? 2;
    const rawPrice = Number(p.prices?.price || '0');
    // Decimal(12, 0) requires integers, assuming the base code prefers amount as integer or float.
    // If GBP -> minor 2 -> 1800 means 18.00. We will store 18 if the system is designed for it, or 1800 if it stores minor units.
    // Wait, let's keep it as the value divided by 10^minorUnit since standard is decimal
    // If the schema is Decimal(12, 0), it cuts off decimals.
    // So 1800 / 100 = 18.
    const basePrice = Math.round(rawPrice / Math.pow(10, minorUnit));

    // Upload remote image URLs to MinIO before storing product image URLs.
    const images: string[] = [];
    const assetIds: string[] = [];
    if (!skipImages && p.images && p.images.length > 0) {
      for (const img of p.images) {
        try {
          const urlStr = img.src?.trim();
          if (urlStr?.startsWith('http')) {
            const uploaded = await uploadSeedImageFromUrl(prisma, urlStr);
            images.push(uploaded.url);
            assetIds.push(uploaded.assetId);
          }
        } catch (e) {
          console.error(
            `Failed to upload seed image ${img.src}:`,
            e instanceof Error ? e.message : e,
          );
        }
      }
    }

    // Tags
    const tagsToConnect = (p.tags || [])
      .map((t) => tagMap.get(t.slug))
      .filter(Boolean)
      .map((t) => ({ id: t!.id }));

    // Randomized fields
    const randomViewCount = Math.floor(Math.random() * 1000);
    const randomDaysAgo = Math.floor(Math.random() * 365);
    const randomCreatedAt = new Date();
    randomCreatedAt.setDate(randomCreatedAt.getDate() - randomDaysAgo);

    const createdProduct = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        name: finalName,
        category_id: categoryId,
        category_name: categoryName,
        tax_category_id: standardTaxCategory.id,
        brand_id: brandId,
        brand_name: brandName,
        description: p.description ? decodeHtmlEntities(p.description) : null,
        short_desc: p.short_description
          ? decodeHtmlEntities(p.short_description)
          : null,
        sku: finalSku,
        base_price: basePrice,
        ...(images.length > 0 ? { images } : {}),
        status: product_status.ACTIVE,
        quantity: p.is_in_stock ? 100 : 0,
        tags: { set: [], connect: tagsToConnect },
        view_count: randomViewCount,
        created_at: randomCreatedAt,
      },
      create: {
        name: finalName,
        slug: p.slug,
        category_id: categoryId,
        category_name: categoryName,
        tax_category_id: standardTaxCategory.id,
        brand_id: brandId,
        brand_name: brandName,
        description: p.description ? decodeHtmlEntities(p.description) : null,
        short_desc: p.short_description
          ? decodeHtmlEntities(p.short_description)
          : null,
        sku: finalSku,
        base_price: basePrice,
        images,
        status: product_status.ACTIVE,
        quantity: p.is_in_stock ? 100 : 0,
        tags: { connect: tagsToConnect },
        view_count: randomViewCount,
        created_at: randomCreatedAt,
      },
    });

    // Create or update Inventory
    await prisma.inventory.upsert({
      where: { product_id: createdProduct.id },
      update: {
        product_name: createdProduct.name,
      },
      create: {
        product_id: createdProduct.id,
        product_name: createdProduct.name,
        quantity: p.is_in_stock ? 100 : 0,
        is_tracking: true,
      },
    });

    // Link Assets to Product
    for (const assetId of assetIds) {
      await prisma.assetLink.upsert({
        where: {
          asset_id_entity_id_entity_type: {
            asset_id: assetId,
            entity_id: createdProduct.id,
            entity_type: 'product',
          },
        },
        update: {},
        create: {
          asset_id: assetId,
          entity_id: createdProduct.id,
          entity_type: 'product',
        },
      });
    }

    seededCount++;
  }
}

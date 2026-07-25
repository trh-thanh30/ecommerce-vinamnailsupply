import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { asset_access_type, asset_type, PrismaClient } from '@prisma/client';
import { createHash } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { decodeHtmlEntities, replaceCdnUrl } from './seed-utils';

const publicDirName = process.env.STORAGE_PUBLIC_DIR_NAME || 'public';
const assetCdnUrl = (
  process.env.ASSET_CDN_URL || 'http://localhost:3000/cdn'
).replace(/\/$/, '');
const minioPublicBucket = process.env.MINIO_BUCKET_PUBLIC || 'ecommerce-public';

let minioClient: S3Client | undefined;

export interface CategorySeed {
  id: number;
  name: string;
  slug: string;
  description?: string;
  parent?: number;
  image?: {
    src?: string;
    thumbnail?: string;
  } | null;
  sort_order?: number;
  is_active?: boolean;
}

export interface SeedCategoriesOptions {
  mode?: 'upsert' | 'create-only';
}

function getCategoryImageSource(category: CategorySeed): string | null {
  return category.image?.src || category.image?.thumbnail || null;
}

function createMinioClient() {
  const accessKey = process.env.MINIO_ACCESS_KEY;
  const secretKey = process.env.MINIO_SECRET_KEY;
  if (!accessKey || !secretKey) {
    throw new Error(
      'MINIO_ACCESS_KEY and MINIO_SECRET_KEY are required to seed category images into MinIO',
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

function categoryImageFileName(imageUrl: string, contentType: string) {
  const url = new URL(imageUrl);
  const basename = path.basename(url.pathname) || 'category-image';
  const sourceExtension = path.extname(basename);
  const extension =
    sourceExtension ||
    (contentType === 'image/png'
      ? '.png'
      : contentType === 'image/webp'
        ? '.webp'
        : contentType === 'image/svg+xml'
          ? '.svg'
          : '.jpg');
  const safeName = path
    .basename(basename, sourceExtension)
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 80);
  const hash = createHash('sha1').update(imageUrl).digest('hex').slice(0, 12);
  return `${hash}-${safeName}${extension}`;
}

async function syncCategoryImage(
  prisma: PrismaClient,
  imageSource: string | null,
): Promise<string | null> {
  if (!imageSource) return null;

  const imageUrl = replaceCdnUrl(imageSource);

  if (!imageSource.startsWith('http')) {
    return imageUrl;
  }

  try {
    const existingAsset = await prisma.asset.findFirst({
      where: {
        type: asset_type.IMAGE,
        access_type: asset_access_type.PUBLIC,
        is_deleted: false,
        metadata: {
          path: ['source_url'],
          equals: imageSource,
        },
      },
    });

    if (existingAsset) {
      const cleanPath = existingAsset.path.startsWith(`${publicDirName}/`)
        ? existingAsset.path.slice(publicDirName.length + 1)
        : existingAsset.path;
      return `${assetCdnUrl}/${cleanPath}`;
    }

    const response = await fetch(imageSource, {
      headers: { 'User-Agent': 'ecommerce-category-seed/1.0' },
    });
    if (!response.ok) {
      throw new Error(`Failed to download remote image (${response.status})`);
    }

    const mimeType =
      response.headers.get('content-type')?.split(';')[0]?.trim() ||
      'image/jpeg';
    if (!mimeType.startsWith('image/')) {
      throw new Error(`Remote URL is not an image (${mimeType})`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    const fileName = categoryImageFileName(imageSource, mimeType);
    const objectKey = `category-seed/${fileName}`;
    minioClient ??= createMinioClient();
    await minioClient.send(
      new PutObjectCommand({
        Bucket: minioPublicBucket,
        Key: objectKey,
        Body: buffer,
        ContentLength: buffer.length,
        ContentType: mimeType,
      }),
    );

    await prisma.asset.create({
      data: {
        original_name: path.basename(new URL(imageSource).pathname) || fileName,
        filename: fileName,
        mime_type: mimeType,
        size: buffer.length,
        path: `${publicDirName}/${objectKey}`,
        access_type: asset_access_type.PUBLIC,
        type: asset_type.IMAGE,
        folder: 'category-seed',
        metadata: {
          source_url: imageSource,
          storage_driver: 'minio',
          minio_bucket: minioPublicBucket,
          minio_key: objectKey,
        },
      },
    });

    return `${assetCdnUrl}/${objectKey}`;
  } catch (error) {
    console.error(
      `Failed to sync category image ${imageSource}:`,
      error instanceof Error ? error.message : error,
    );
  }

  return imageUrl;
}

export async function seedCategoriesJSON(
  prisma: PrismaClient,
  dataDir: string,
  options: SeedCategoriesOptions = {},
) {
  const mode = options.mode ?? 'upsert';
  const categoriesFilePath = path.join(dataDir, 'categories.json');
  if (!fs.existsSync(categoriesFilePath)) {
    console.log(
      `\n⚠️ No categories.json found at ${categoriesFilePath}. Skipping category JSON seeding.`,
    );
    return;
  }

  console.log(
    `\n📂 Found categories.json at ${categoriesFilePath}, seeding categories...`,
  );
  const categoriesContent = fs.readFileSync(categoriesFilePath, 'utf-8');
  const parsedCategories = JSON.parse(categoriesContent);
  const categoriesData: CategorySeed[] = Array.isArray(parsedCategories)
    ? parsedCategories
    : [parsedCategories];

  console.log(`🏷️ Seeding ${categoriesData.length} categories...`);

  // Map to store mapping between JSON ID and Prisma UUID
  const idMap = new Map<number, string>();
  const localSet = new Set<string>();
  const createdSlugs = new Set<string>();

  // Pass 1: Upsert all categories without setting parent_id
  console.log('🔄 Pass 1: Creating/Upserting categories...');
  for (const c of categoriesData) {
    const existingBySlug = await prisma.category.findUnique({
      where: { slug: c.slug },
    });
    if (mode === 'create-only' && existingBySlug) {
      console.log(`↪️  Category ${c.slug} already exists. Skipping.`);
      idMap.set(c.id, existingBySlug.id);
      continue;
    }

    const decodedName = decodeHtmlEntities(c.name);
    let finalName = decodedName;
    let suffixCount = 0;

    // Handle name collisions
    while (true) {
      const existingByName = await prisma.category.findUnique({
        where: { name: finalName },
      });
      if (
        (existingByName && existingByName.slug !== c.slug) ||
        localSet.has(finalName)
      ) {
        suffixCount++;
        finalName = `${decodedName} (${suffixCount})`;
      } else {
        break;
      }
    }
    localSet.add(finalName);

    const imageUrl = await syncCategoryImage(prisma, getCategoryImageSource(c));

    const data = {
      name: finalName,
      slug: c.slug,
      description: c.description ? decodeHtmlEntities(c.description) : null,
      image_url: imageUrl,
      sort_order: c.sort_order || 0,
      is_active: typeof c.is_active === 'boolean' ? c.is_active : true,
    };

    const upserted =
      mode === 'create-only'
        ? await prisma.category.create({ data })
        : await prisma.category.upsert({
            where: { slug: c.slug },
            update: {
              name: data.name,
              description: data.description,
              image_url: data.image_url,
              sort_order: data.sort_order,
              is_active: data.is_active,
            },
            create: data,
          });

    if (mode === 'create-only') {
      createdSlugs.add(c.slug);
    }

    idMap.set(c.id, upserted.id);
  }

  // Pass 2: Update parent_id relationships
  console.log('🔄 Pass 2: Updating parent-child relationships...');
  for (const c of categoriesData) {
    if (mode === 'create-only' && !createdSlugs.has(c.slug)) {
      continue;
    }

    if (c.parent && c.parent > 0) {
      const parentUuid = idMap.get(c.parent);
      if (parentUuid) {
        await prisma.category.update({
          where: { slug: c.slug },
          data: {
            parent_id: parentUuid,
          },
        });
      } else {
        console.warn(
          `⚠️ Parent ID ${c.parent} not found for category ${c.slug}`,
        );
      }
    } else {
      // Root category
      await prisma.category.update({
        where: { slug: c.slug },
        data: {
          parent_id: null,
        },
      });
    }
  }
  console.log('✅ Category seeding completed.');
}

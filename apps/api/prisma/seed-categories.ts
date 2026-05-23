import { asset_access_type, asset_type, PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { decodeHtmlEntities, downloadFile, replaceCdnUrl } from './seed-utils';

const storageRootDir = process.env.STORAGE_ROOT_DIR || '/app/storage';
const publicDir = path.join(
  storageRootDir,
  process.env.STORAGE_PUBLIC_DIR_NAME || 'public',
);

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
    const urlObj = new URL(imageSource);
    const fileName = path.basename(urlObj.pathname);
    const localPath = path.join(publicDir, urlObj.pathname);

    await downloadFile(imageSource, localPath);

    const stats = fs.statSync(localPath);
    const ext = path.extname(fileName).slice(1).toLowerCase();
    const mimeType = ext ? `image/${ext}` : 'image/jpeg';

    const existingAsset = await prisma.asset.findFirst({
      where: { filename: fileName, path: urlObj.pathname },
    });

    if (!existingAsset) {
      await prisma.asset.create({
        data: {
          original_name: fileName,
          filename: fileName,
          mime_type: mimeType,
          size: stats.size,
          path: urlObj.pathname,
          access_type: asset_access_type.PUBLIC,
          type: asset_type.IMAGE,
          folder: path.dirname(urlObj.pathname),
        },
      });
    }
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

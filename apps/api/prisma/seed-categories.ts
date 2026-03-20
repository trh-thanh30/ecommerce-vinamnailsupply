import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { decodeHtmlEntities, replaceCdnUrl } from './seed-utils';

export interface CategorySeed {
  id: number;
  name: string;
  slug: string;
  description?: string;
  parent: number;
  image?: {
    src?: string;
  };
  sort_order?: number;
  is_active?: boolean;
}

export async function seedCategoriesJSON(
  prisma: PrismaClient,
  dataDir: string,
) {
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

  // Pass 1: Upsert all categories without setting parent_id
  console.log('🔄 Pass 1: Creating/Upserting categories...');
  for (const c of categoriesData) {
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

    const imageUrl = c.image?.src ? replaceCdnUrl(c.image.src) : null;

    const upserted = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {
        name: finalName,
        description: c.description ? decodeHtmlEntities(c.description) : null,
        image_url: imageUrl,
        sort_order: c.sort_order || 0,
        is_active: typeof c.is_active === 'boolean' ? c.is_active : true,
      },
      create: {
        name: finalName,
        slug: c.slug,
        description: c.description ? decodeHtmlEntities(c.description) : null,
        image_url: imageUrl,
        sort_order: c.sort_order || 0,
        is_active: typeof c.is_active === 'boolean' ? c.is_active : true,
      },
    });

    idMap.set(c.id, upserted.id);
  }

  // Pass 2: Update parent_id relationships
  console.log('🔄 Pass 2: Updating parent-child relationships...');
  for (const c of categoriesData) {
    if (c.parent > 0) {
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

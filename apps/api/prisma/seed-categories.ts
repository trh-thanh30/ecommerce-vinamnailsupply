import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { decodeHtmlEntities, replaceCdnUrl } from './seed-utils';

export interface CategorySeed {
  name: string;
  slug: string;
  description?: string;
  image_url?: string;
  parent_slug?: string;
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

  const localSet = new Set<string>();

  for (const c of categoriesData) {
    let parentId: string | null = null;
    if (c.parent_slug) {
      const parent = await prisma.category.findUnique({
        where: { slug: c.parent_slug },
      });
      if (parent) {
        parentId = parent.id;
      }
    }

    const decodedName = decodeHtmlEntities(c.name);
    let finalName = decodedName;
    let suffixCount = 0;

    while (true) {
      const existingByName = await prisma.category.findUnique({
        where: { name: finalName },
      });
      // If it exists and belongs to a different slug, OR if our local script already assigned this name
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

    await prisma.category.upsert({
      where: { slug: c.slug },
      update: {
        name: finalName,
        description: c.description ? decodeHtmlEntities(c.description) : null,
        image_url: c.image_url ? replaceCdnUrl(c.image_url) : null,
        parent_id: parentId,
        sort_order: c.sort_order || 0,
        is_active: typeof c.is_active === 'boolean' ? c.is_active : true,
      },
      create: {
        name: finalName,
        slug: c.slug,
        description: c.description ? decodeHtmlEntities(c.description) : null,
        image_url: c.image_url ? replaceCdnUrl(c.image_url) : null,
        parent_id: parentId,
        sort_order: c.sort_order || 0,
        is_active: typeof c.is_active === 'boolean' ? c.is_active : true,
      },
    });
  }
}

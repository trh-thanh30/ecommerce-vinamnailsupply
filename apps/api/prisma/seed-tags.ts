import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { decodeHtmlEntities } from './seed-utils';

export interface TagSeed {
  name: string;
  slug: string;
  description?: string;
}

export async function seedTags(prisma: PrismaClient, dataDir: string) {
  const tagsFilePath = path.join(dataDir, 'tags.json');
  if (!fs.existsSync(tagsFilePath)) {
    console.log(
      `\n⚠️ No tags.json found at ${tagsFilePath}. Skipping tag seeding.`,
    );
    return;
  }

  console.log(`\n🏷️ Found tags.json at ${tagsFilePath}, seeding tags...`);
  const tagsContent = fs.readFileSync(tagsFilePath, 'utf-8');
  const parsedTags = JSON.parse(tagsContent);
  const tagsData: TagSeed[] = Array.isArray(parsedTags)
    ? parsedTags
    : [parsedTags];

  console.log(`🏷️ Seeding ${tagsData.length} tags...`);

  const localSet = new Set<string>();

  for (const t of tagsData) {
    const decodedName = decodeHtmlEntities(t.name);
    let finalName = decodedName;
    let suffixCount = 0;

    while (true) {
      const existingByName = await prisma.tag.findUnique({
        where: { name: finalName },
      });
      if (
        (existingByName && existingByName.slug !== t.slug) ||
        localSet.has(finalName)
      ) {
        suffixCount++;
        finalName = `${decodedName} (${suffixCount})`;
      } else {
        break;
      }
    }

    localSet.add(finalName);

    await prisma.tag.upsert({
      where: { slug: t.slug },
      update: {
        name: finalName,
        description: t.description ? decodeHtmlEntities(t.description) : null,
      },
      create: {
        name: finalName,
        slug: t.slug,
        description: t.description ? decodeHtmlEntities(t.description) : null,
      },
    });
  }
}

import { PrismaClient, brand_status } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { decodeHtmlEntities, replaceCdnUrl } from './seed-utils';

export interface BrandSeed {
  name: string;
  slug: string;
  description?: string;
  logo_url?: string;
  status?: string;
  is_active?: boolean;
}

export async function seedBrands(prisma: PrismaClient, dataDir: string) {
  const brandsFilePath = path.join(dataDir, 'brands.json');
  if (!fs.existsSync(brandsFilePath)) {
    console.log(
      `\n⚠️ No brands.json found at ${brandsFilePath}. Skipping brand seeding.`,
    );
    return;
  }

  console.log(`\n🏢 Found brands.json at ${brandsFilePath}, seeding brands...`);
  const brandsContent = fs.readFileSync(brandsFilePath, 'utf-8');
  const parsedBrands = JSON.parse(brandsContent);
  const brandsData: BrandSeed[] = Array.isArray(parsedBrands)
    ? parsedBrands
    : [parsedBrands];

  console.log(`🏷️ Seeding ${brandsData.length} brands...`);

  const localSet = new Set<string>();

  for (const b of brandsData) {
    const decodedName = decodeHtmlEntities(b.name);
    let finalName = decodedName;
    let suffixCount = 0;

    while (true) {
      const existingByName = await prisma.brand.findUnique({
        where: { name: finalName },
      });
      if (
        (existingByName && existingByName.slug !== b.slug) ||
        localSet.has(finalName)
      ) {
        suffixCount++;
        finalName = `${decodedName} (${suffixCount})`;
      } else {
        break;
      }
    }

    localSet.add(finalName);

    await prisma.brand.upsert({
      where: { slug: b.slug },
      update: {
        name: finalName,
        description: b.description ? decodeHtmlEntities(b.description) : '',
        logo_url: b.logo_url ? replaceCdnUrl(b.logo_url) : null,
        status:
          b.status === 'INACTIVE' ? brand_status.INACTIVE : brand_status.ACTIVE,
      },
      create: {
        name: finalName,
        slug: b.slug,
        description: b.description ? decodeHtmlEntities(b.description) : '',
        logo_url: b.logo_url ? replaceCdnUrl(b.logo_url) : null,
        status:
          b.status === 'INACTIVE' ? brand_status.INACTIVE : brand_status.ACTIVE,
      },
    });
  }
}

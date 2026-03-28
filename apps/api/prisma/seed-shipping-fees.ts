import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

export interface ShippingFeeSeed {
  country: string;
  area?: string | null;
  min_distance?: number | null;
  max_distance?: number | null;
  base_fee: number;
  per_km_fee?: number | null;
  free_above?: number | null;
}

export async function seedShippingFees(prisma: PrismaClient, dataDir: string) {
  const feesFilePath = path.join(dataDir, 'shipping-fees.json');
  if (!fs.existsSync(feesFilePath)) {
    console.log(
      `\n⚠️ No shipping-fees.json found at ${feesFilePath}. Skipping shipping fee seeding.`,
    );
    return;
  }

  console.log(
    `\n🚚 Found shipping-fees.json at ${feesFilePath}, seeding shipping fees...`,
  );
  const feesContent = fs.readFileSync(feesFilePath, 'utf-8');
  const parsedFees = JSON.parse(feesContent);
  const feesData: ShippingFeeSeed[] = Array.isArray(parsedFees)
    ? parsedFees
    : [parsedFees];

  console.log(`📦 Seeding ${feesData.length} shipping fee records...`);

  for (const fee of feesData) {
    // Unique identifier for shipping fee is combination of country, area, min_distance, max_distance
    const existing = await prisma.shippingFee.findFirst({
      where: {
        country: fee.country,
        area: fee.area === undefined ? null : fee.area,
        min_distance: fee.min_distance === undefined ? null : fee.min_distance,
        max_distance: fee.max_distance === undefined ? null : fee.max_distance,
      },
    });

    if (existing) {
      await prisma.shippingFee.update({
        where: { id: existing.id },
        data: {
          base_fee: fee.base_fee,
          per_km_fee: fee.per_km_fee,
          free_above: fee.free_above,
        },
      });
    } else {
      await prisma.shippingFee.create({
        data: {
          country: fee.country,
          area: fee.area,
          min_distance: fee.min_distance,
          max_distance: fee.max_distance,
          base_fee: fee.base_fee,
          per_km_fee: fee.per_km_fee,
          free_above: fee.free_above,
        },
      });
    }
  }
  console.log('✅ Seeding shipping fees completed.');
}

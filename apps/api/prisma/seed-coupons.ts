import { Coupon, PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

export interface CouponSeed {
  code: string;
  name: string;
  type: string;
  target: string;
  discount_value: number;
  max_discount?: number | null;
  min_order_value?: number | null;
  usage_limit?: number | null;
  per_user_limit?: number;
  is_active?: boolean;
}

export async function seedCoupons(prisma: PrismaClient, dataDir: string) {
  const couponsFilePath = path.join(dataDir, 'coupons.json');
  if (!fs.existsSync(couponsFilePath)) {
    console.log(
      `\n⚠️ No coupons.json found at ${couponsFilePath}. Skipping coupon seeding.`,
    );
    return;
  }

  console.log(
    `\n🏷️ Found coupons.json at ${couponsFilePath}, seeding coupons...`,
  );
  const couponsContent = fs.readFileSync(couponsFilePath, 'utf-8');
  const parsedCoupons = JSON.parse(couponsContent);
  const couponsData: CouponSeed[] = Array.isArray(parsedCoupons)
    ? parsedCoupons
    : [parsedCoupons];

  console.log(`📦 Seeding ${couponsData.length} coupon records...`);

  for (const couponData of couponsData) {
    await prisma.coupon.upsert({
      where: { code: couponData.code },
      update: {
        name: couponData.name,
        type: couponData.type as any,
        target: couponData.target as any,
        discount_value: couponData.discount_value,
        max_discount: couponData.max_discount,
        min_order_value: couponData.min_order_value,
        usage_limit: couponData.usage_limit,
        per_user_limit: couponData.per_user_limit ?? 1,
        is_active: couponData.is_active ?? true,
      },
      create: {
        code: couponData.code,
        name: couponData.name,
        type: couponData.type as any,
        target: couponData.target as any,
        discount_value: couponData.discount_value,
        max_discount: couponData.max_discount,
        min_order_value: couponData.min_order_value,
        usage_limit: couponData.usage_limit,
        per_user_limit: couponData.per_user_limit ?? 1,
        is_active: couponData.is_active ?? true,
      },
    });
  }
  console.log('✅ Seeding coupons completed.');
}

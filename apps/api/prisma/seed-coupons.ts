import {
  coupon_rule_type,
  coupon_type,
  discount_target,
  Prisma,
  PrismaClient,
} from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

export interface CouponQuantityTierSeed {
  min_quantity: number;
  discount_value: number;
  max_discount?: number | null;
}

export interface CouponSeed {
  code: string;
  name: string;
  type: coupon_type;
  rule_type?: coupon_rule_type;
  target: discount_target;
  discount_value: number;
  max_discount?: number | null;
  min_order_value?: number | null;
  usage_limit?: number | null;
  per_user_limit?: number;
  is_active?: boolean;
  allow_coupon_stacking?: boolean;
  allow_loyalty_stacking?: boolean;
  product_slugs?: string[];
  category_slugs?: string[];
  quantity_tiers?: CouponQuantityTierSeed[];
  start_at?: string | null;
  end_at?: string | null;
}

export interface SeedCouponsOptions {
  mode?: 'upsert' | 'create-only';
}

function toDate(value?: string | null) {
  return value ? new Date(value) : null;
}

function buildCouponData(
  couponData: CouponSeed,
  productIds: string[],
  categoryIds: string[],
): Prisma.CouponCreateInput {
  const ruleType = couponData.rule_type ?? coupon_rule_type.FLAT;

  return {
    code: couponData.code,
    name: couponData.name,
    type: couponData.type,
    rule_type: ruleType,
    target: couponData.target,
    discount_value: couponData.discount_value,
    max_discount: couponData.max_discount ?? null,
    min_order_value: couponData.min_order_value ?? null,
    usage_limit: couponData.usage_limit ?? null,
    per_user_limit: couponData.per_user_limit ?? 1,
    is_active: couponData.is_active ?? true,
    allow_coupon_stacking: couponData.allow_coupon_stacking ?? false,
    allow_loyalty_stacking: couponData.allow_loyalty_stacking ?? false,
    start_at: toDate(couponData.start_at),
    end_at: toDate(couponData.end_at),
    products: productIds.length
      ? { connect: productIds.map((id) => ({ id })) }
      : undefined,
    categories: categoryIds.length
      ? { connect: categoryIds.map((id) => ({ id })) }
      : undefined,
    quantity_tiers:
      ruleType === coupon_rule_type.QUANTITY_TIER
        ? {
            create: [...(couponData.quantity_tiers ?? [])]
              .sort((a, b) => a.min_quantity - b.min_quantity)
              .map((tier) => ({
                min_quantity: tier.min_quantity,
                discount_value: tier.discount_value,
                max_discount: tier.max_discount ?? null,
              })),
          }
        : undefined,
  };
}

export async function seedCoupons(
  prisma: PrismaClient,
  dataDir: string,
  options: SeedCouponsOptions = {},
) {
  const mode = options.mode ?? 'upsert';
  const couponsFilePath = path.join(dataDir, 'coupons.json');
  if (!fs.existsSync(couponsFilePath)) {
    console.log(
      `\nNo coupons.json found at ${couponsFilePath}. Skipping coupon seeding.`,
    );
    return;
  }

  console.log(`\nFound coupons.json at ${couponsFilePath}, seeding coupons...`);
  const couponsContent = fs.readFileSync(couponsFilePath, 'utf-8');
  const parsedCoupons = JSON.parse(couponsContent);
  const couponsData: CouponSeed[] = Array.isArray(parsedCoupons)
    ? parsedCoupons
    : [parsedCoupons];

  console.log(`Seeding ${couponsData.length} coupon records...`);

  for (const couponData of couponsData) {
    const existingCoupon = await prisma.coupon.findUnique({
      where: { code: couponData.code },
    });

    if (mode === 'create-only' && existingCoupon) {
      console.log(`↪️  Coupon ${couponData.code} already exists. Skipping.`);
      continue;
    }

    const products = couponData.product_slugs?.length
      ? await prisma.product.findMany({
          where: { slug: { in: couponData.product_slugs } },
          select: { id: true, slug: true },
        })
      : [];
    const categories = couponData.category_slugs?.length
      ? await prisma.category.findMany({
          where: { slug: { in: couponData.category_slugs } },
          select: { id: true, slug: true },
        })
      : [];

    const missingProductSlugs = (couponData.product_slugs ?? []).filter(
      (slug) => !products.some((product) => product.slug === slug),
    );
    const missingCategorySlugs = (couponData.category_slugs ?? []).filter(
      (slug) => !categories.some((category) => category.slug === slug),
    );

    if (missingProductSlugs.length) {
      console.warn(
        `Coupon ${couponData.code}: missing product slugs ${missingProductSlugs.join(', ')}`,
      );
    }

    if (missingCategorySlugs.length) {
      console.warn(
        `Coupon ${couponData.code}: missing category slugs ${missingCategorySlugs.join(', ')}`,
      );
    }

    if (couponData.target === discount_target.PRODUCT && !products.length) {
      console.warn(
        `Coupon ${couponData.code}: no target products found. Skipping.`,
      );
      continue;
    }

    if (
      couponData.rule_type === coupon_rule_type.QUANTITY_TIER &&
      !couponData.quantity_tiers?.length
    ) {
      console.warn(`Coupon ${couponData.code}: no quantity tiers. Skipping.`);
      continue;
    }

    const createData = buildCouponData(
      couponData,
      products.map((product) => product.id),
      categories.map((category) => category.id),
    );

    if (mode === 'create-only') {
      await prisma.coupon.create({ data: createData });
    } else {
      await prisma.coupon.upsert({
        where: { code: couponData.code },
        update: {
          ...createData,
          products: { set: products.map((product) => ({ id: product.id })) },
          categories: {
            set: categories.map((category) => ({ id: category.id })),
          },
          quantity_tiers: {
            deleteMany: {},
            ...(createData.quantity_tiers ?? {}),
          },
        },
        create: createData,
      });
    }
  }

  console.log('Seeding coupons completed.');
}

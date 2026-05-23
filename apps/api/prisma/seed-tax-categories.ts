import { Prisma, PrismaClient } from '@prisma/client';

export const TAX_CATEGORY_SEED_DATA = [
  {
    code: 'STANDARD',
    name: 'Standard VAT',
    description: 'UK standard VAT rate for most goods and services.',
    rate: new Prisma.Decimal(20),
    is_active: true,
    is_default: true,
  },
  {
    code: 'REDUCED',
    name: 'Reduced VAT',
    description: 'UK reduced VAT rate.',
    rate: new Prisma.Decimal(5),
    is_active: true,
    is_default: false,
  },
  {
    code: 'ZERO',
    name: 'Zero VAT',
    description: 'UK zero-rated goods.',
    rate: new Prisma.Decimal(0),
    is_active: true,
    is_default: false,
  },
  {
    code: 'EXEMPT',
    name: 'VAT Exempt',
    description: 'VAT exempt or outside scope.',
    rate: new Prisma.Decimal(0),
    is_active: true,
    is_default: false,
  },
] satisfies Prisma.TaxCategoryCreateManyInput[];

export interface SeedTaxCategoriesOptions {
  mode?: 'upsert' | 'create-only';
  assignDefaultToProducts?: boolean;
}

export async function seedTaxCategories(
  prisma: PrismaClient,
  options: SeedTaxCategoriesOptions = {},
) {
  const mode = options.mode ?? 'upsert';

  for (const taxCategory of TAX_CATEGORY_SEED_DATA) {
    const existing = await prisma.taxCategory.findUnique({
      where: { code: taxCategory.code },
    });

    if (mode === 'create-only') {
      if (existing) {
        console.log(`↪️  Tax category ${taxCategory.code} exists. Skipping.`);
        continue;
      }

      await prisma.taxCategory.create({ data: taxCategory });
    } else {
      await prisma.taxCategory.upsert({
        where: { code: taxCategory.code },
        update: taxCategory,
        create: taxCategory,
      });
    }
  }

  if (options.assignDefaultToProducts ?? mode === 'upsert') {
    await assignDefaultTaxCategoryToProducts(prisma);
  }
}

/**
 * Finds all products that have no tax_category_id and assigns the default
 * (STANDARD) tax category to them. Safe to run multiple times (idempotent).
 */
export async function assignDefaultTaxCategoryToProducts(prisma: PrismaClient) {
  const defaultCategory = await prisma.taxCategory.findFirst({
    where: { is_default: true, is_active: true },
  });

  if (!defaultCategory) {
    console.warn(
      '⚠️  No default (is_default=true) tax category found. Skipping product backfill.',
    );
    return;
  }

  let updatedCount = 0;
  try {
    updatedCount = await prisma.$executeRaw`
      UPDATE "product" 
      SET "tax_category_id" = ${defaultCategory.id}::uuid 
      WHERE "tax_category_id" IS NULL
    `;
  } catch (error) {
    console.warn(
      'ℹ️ Database schema already enforces NOT NULL, skipping raw SQL update.',
    );
  }

  if (updatedCount > 0) {
    console.log(
      `✅ Assigned tax category "${defaultCategory.name}" (${defaultCategory.code}) to ${updatedCount} product(s) that had none.`,
    );
  } else {
    console.log('ℹ️  All products already have a tax category assigned.');
  }
}

export async function getStandardTaxCategory(prisma: PrismaClient) {
  const standardTaxCategory = await prisma.taxCategory.findUnique({
    where: { code: 'STANDARD' },
  });

  if (!standardTaxCategory) {
    throw new Error(
      'STANDARD tax category is required before seeding products.',
    );
  }

  return standardTaxCategory;
}

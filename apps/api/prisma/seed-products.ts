import { PrismaClient, product_status } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { decodeHtmlEntities, replaceCdnUrl } from './seed-utils';

export interface ProductSeed {
  id: number;
  name: string;
  slug: string;
  parent: number;
  type: string;
  sku: string;
  short_description: string;
  description: string;
  prices: {
    price: string;
    regular_price: string;
    sale_price: string;
    currency_minor_unit: number;
  };
  images: Array<{ src: string }>;
  categories: Array<{ slug: string; name: string }>;
  tags: Array<{ slug: string; name: string }>;
  brands: Array<{ slug: string; name: string }>;
  is_in_stock: boolean;
}

export async function seedProductsJSON(prisma: PrismaClient, dataDir: string) {
  const productsFilePath = path.join(dataDir, 'products.json');
  if (!fs.existsSync(productsFilePath)) {
    console.log(
      `\n⚠️ No products.json found at ${productsFilePath}. Skipping product seeding.`,
    );
    return;
  }

  console.log(`\n📦 Found products.json at ${productsFilePath}, loading...`);
  const productsContent = fs.readFileSync(productsFilePath, 'utf-8');
  const parsedProducts = JSON.parse(productsContent);
  const productsData: ProductSeed[] = Array.isArray(parsedProducts)
    ? parsedProducts
    : [parsedProducts];

  // Pre-fetch categories, tags, brands for quick lookup
  const dbCategories = await prisma.category.findMany();
  const dbTags = await prisma.tag.findMany();
  const dbBrands = await prisma.brand.findMany();

  const categoryMap = new Map(dbCategories.map((c) => [c.slug, c]));
  const tagMap = new Map(dbTags.map((t) => [t.slug, t]));
  const brandMap = new Map(dbBrands.map((b) => [b.slug, b]));

  // Ensure we have a fallback category since category_id is required
  let fallbackCategoryId = dbCategories[0]?.id;
  if (!fallbackCategoryId) {
    const defaultCat = await prisma.category.create({
      data: {
        name: 'Uncategorized',
        slug: 'uncategorized',
      },
    });
    fallbackCategoryId = defaultCat.id;
    categoryMap.set(defaultCat.slug, defaultCat);
  }

  const localNameSet = new Set<string>();
  const localSkuSet = new Set<string>();

  // Filter out variations for now, only seed parent products
  const parentProducts = productsData.filter(
    (p) => p.parent === 0 || !p.parent,
  );

  console.log(`🏷️ Seeding ${parentProducts.length} parent products...`);
  for (const p of parentProducts) {
    const decodedName = decodeHtmlEntities(p.name);
    let finalName = decodedName;
    let suffixCount = 0;

    while (true) {
      const existingByName = await prisma.product.findUnique({
        where: { name: finalName },
      });
      if (
        (existingByName && existingByName.slug !== p.slug) ||
        localNameSet.has(finalName)
      ) {
        suffixCount++;
        finalName = `${decodedName} (${suffixCount})`;
      } else {
        break;
      }
    }
    localNameSet.add(finalName);

    // Resolve Category
    let categoryId: string = fallbackCategoryId;
    let categoryName: string | null = null;
    if (p.categories && p.categories.length > 0) {
      const cat = categoryMap.get(p.categories[0].slug);
      if (cat) {
        categoryId = cat.id;
        categoryName = cat.name;
      }
    }

    // Resolve Brand
    let brandId: string | null = null;
    let brandName: string | null = null;
    if (p.brands && p.brands.length > 0) {
      const brand = brandMap.get(p.brands[0].slug);
      if (brand) {
        brandId = brand.id;
        brandName = brand.name;
      }
    }

    // Resolve SKU uniqueness
    let finalSku = p.sku ? String(p.sku).trim() : null;
    if (finalSku === '') finalSku = null;

    if (finalSku) {
      let skuSuffix = 0;
      let checkSku = finalSku;
      while (true) {
        const existingBySku = await prisma.product.findUnique({
          where: { sku: checkSku },
        });
        if (
          (existingBySku && existingBySku.slug !== p.slug) ||
          localSkuSet.has(checkSku)
        ) {
          skuSuffix++;
          checkSku = `${finalSku}-${skuSuffix}`;
        } else {
          break;
        }
      }
      finalSku = checkSku;
      localSkuSet.add(finalSku);
    }

    // Resolve Price
    const minorUnit = p.prices?.currency_minor_unit ?? 2;
    const rawPrice = Number(p.prices?.price || '0');
    // Decimal(12, 0) requires integers, assuming the base code prefers amount as integer or float.
    // If GBP -> minor 2 -> 1800 means 18.00. We will store 18 if the system is designed for it, or 1800 if it stores minor units.
    // Wait, let's keep it as the value divided by 10^minorUnit since standard is decimal
    // If the schema is Decimal(12, 0), it cuts off decimals.
    // So 1800 / 100 = 18.
    const basePrice = Math.round(rawPrice / Math.pow(10, minorUnit));

    // Images
    const images = p.images?.map((img) => replaceCdnUrl(img.src)) || [];

    // Tags
    const tagsToConnect = (p.tags || [])
      .map((t) => tagMap.get(t.slug))
      .filter(Boolean)
      .map((t) => ({ id: t!.id }));

    const createdProduct = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        name: finalName,
        category_id: categoryId,
        category_name: categoryName,
        brand_id: brandId,
        brand_name: brandName,
        description: p.description ? decodeHtmlEntities(p.description) : null,
        short_desc: p.short_description
          ? decodeHtmlEntities(p.short_description)
          : null,
        sku: finalSku,
        base_price: basePrice,
        images,
        status: product_status.ACTIVE,
        quantity: p.is_in_stock ? 100 : 0,
        tags: { set: [], connect: tagsToConnect },
      },
      create: {
        name: finalName,
        slug: p.slug,
        category_id: categoryId,
        category_name: categoryName,
        brand_id: brandId,
        brand_name: brandName,
        description: p.description ? decodeHtmlEntities(p.description) : null,
        short_desc: p.short_description
          ? decodeHtmlEntities(p.short_description)
          : null,
        sku: finalSku,
        base_price: basePrice,
        images,
        status: product_status.ACTIVE,
        quantity: p.is_in_stock ? 100 : 0,
        tags: { connect: tagsToConnect },
      },
    });

    // Create or update Inventory
    await prisma.inventory.upsert({
      where: { product_id: createdProduct.id },
      update: {
        product_name: createdProduct.name,
      },
      create: {
        product_id: createdProduct.id,
        product_name: createdProduct.name,
        quantity: p.is_in_stock ? 100 : 0,
        is_tracking: true,
      },
    });
  }
}

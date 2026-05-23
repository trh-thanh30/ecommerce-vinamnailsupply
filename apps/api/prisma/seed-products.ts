import {
  asset_access_type,
  asset_type,
  PrismaClient,
  product_status,
} from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { decodeHtmlEntities, downloadFile, replaceCdnUrl } from './seed-utils';
import { getStandardTaxCategory } from './seed-tax-categories';

const storageRootDir = process.env.STORAGE_ROOT_DIR || '/app/storage';
const publicDir = path.join(
  storageRootDir,
  process.env.STORAGE_PUBLIC_DIR_NAME || 'public',
);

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

export async function seedProductsJSON(
  prisma: PrismaClient,
  dataDir: string,
  limit: number = 50,
  offset: number = 0,
) {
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
  const standardTaxCategory = await getStandardTaxCategory(prisma);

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

  const productsToSeed = parentProducts.slice(offset, offset + limit);

  console.log(
    `🏷️ Seeding products ${offset + 1} to ${offset + productsToSeed.length} (Total parent products: ${parentProducts.length})...`,
  );
  let seededCount = 0;
  for (const p of productsToSeed) {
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

    // Resolve Category — prefer deepest (child) category from JSON
    let categoryId: string = fallbackCategoryId;
    let categoryName: string | null = null;
    if (p.categories && p.categories.length > 0) {
      // Priority 1: Find a child category (has parent_id) from any entry
      for (const jc of p.categories) {
        const cat = categoryMap.get(jc.slug);
        if (cat && cat.parent_id !== null) {
          categoryId = cat.id;
          categoryName = cat.name;
          break;
        }
      }
      // Priority 2: Fallback to first category that exists in DB
      if (categoryId === fallbackCategoryId) {
        for (const jc of p.categories) {
          const cat = categoryMap.get(jc.slug);
          if (cat) {
            categoryId = cat.id;
            categoryName = cat.name;
            break;
          }
        }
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

    // Images & Synchronization
    // Temporary: keep original image URLs instead of rewriting them to the current CDN URL.
    // const images = p.images?.map((img) => replaceCdnUrl(img.src)) || [];
    // const images = p.images?.map((img) => img.src) || [];
    // if using the replcae url to cdn url
    const images = p.images?.map((img) => replaceCdnUrl(img.src)) || [];

    // Download images locally and create Asset records
    const assetIds: string[] = [];
    if (p.images && p.images.length > 0) {
      for (const img of p.images) {
        try {
          const urlStr = img.src;
          if (urlStr.startsWith('http')) {
            const urlObj = new URL(urlStr);
            const fileName = path.basename(urlObj.pathname);
            const localPath = path.join(publicDir, urlObj.pathname);

            // Download file if not exists
            await downloadFile(urlStr, localPath);

            // Get file stats
            const stats = fs.statSync(localPath);
            const mimeType = 'image/' + path.extname(fileName).slice(1); // Naive mime type

            // Check if Asset already exists
            let asset = await prisma.asset.findFirst({
              where: { filename: fileName, path: urlObj.pathname },
            });

            if (!asset) {
              // Create Asset record
              asset = await prisma.asset.create({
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
            assetIds.push(asset.id);
          }
        } catch (e) {
          console.error(
            `Failed to sync image ${img.src}:`,
            e instanceof Error ? e.message : e,
          );
        }
      }
    }

    // Tags
    const tagsToConnect = (p.tags || [])
      .map((t) => tagMap.get(t.slug))
      .filter(Boolean)
      .map((t) => ({ id: t!.id }));

    // Randomized fields
    const randomViewCount = Math.floor(Math.random() * 1000);
    const randomDaysAgo = Math.floor(Math.random() * 365);
    const randomCreatedAt = new Date();
    randomCreatedAt.setDate(randomCreatedAt.getDate() - randomDaysAgo);

    const createdProduct = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        name: finalName,
        category_id: categoryId,
        category_name: categoryName,
        tax_category_id: standardTaxCategory.id,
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
        view_count: randomViewCount,
        created_at: randomCreatedAt,
      },
      create: {
        name: finalName,
        slug: p.slug,
        category_id: categoryId,
        category_name: categoryName,
        tax_category_id: standardTaxCategory.id,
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
        view_count: randomViewCount,
        created_at: randomCreatedAt,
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

    // Link Assets to Product
    for (const assetId of assetIds) {
      await prisma.assetLink.upsert({
        where: {
          asset_id_entity_id_entity_type: {
            asset_id: assetId,
            entity_id: createdProduct.id,
            entity_type: 'product',
          },
        },
        update: {},
        create: {
          asset_id: assetId,
          entity_id: createdProduct.id,
          entity_type: 'product',
        },
      });
    }

    seededCount++;
  }
}

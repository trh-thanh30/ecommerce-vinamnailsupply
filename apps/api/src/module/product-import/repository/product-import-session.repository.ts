import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Category, Prisma, brand_status, product_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { toSlug } from 'common/helpers/string.util';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ProductImportSession } from '../types/product-import.types';

@Injectable()
export class ProductImportSessionRepository {
  private readonly importsRoot: string;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const storageRoot =
      this.config.get<string>('storage.rootDir') ?? '/app/storage';
    this.importsRoot = join(storageRoot, 'imports');
  }

  createSessionId() {
    return `import_${randomUUID()}`;
  }

  async saveRawFile(sessionId: string, fileName: string, buffer: Buffer) {
    const dir = this.sessionDir(sessionId);
    await mkdir(dir, { recursive: true });
    const storedFileName = `raw-${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    await writeFile(join(dir, storedFileName), buffer);
    return storedFileName;
  }

  async readRawFile(sessionId: string, rawFileName: string) {
    return readFile(join(this.sessionDir(sessionId), rawFileName));
  }

  async saveSession(session: ProductImportSession) {
    const data: Prisma.ProductImportSessionUpsertArgs['create'] = {
      id: session.id,
      file_name: session.file_name,
      raw_file_name: session.raw_file_name,
      status: session.status,
      progress: session.progress,
      error: session.error || null,
      headers: session.headers as any,
      mapping: session.mapping as any,
      rows: session.rows as any,
      items: session.items as any,
      summary: session.summary as any,
      commit_options: (session.commit_options as any) || null,
      commit_result: (session.commit_result as any) || null,
    };

    await this.prisma.productImportSession.upsert({
      where: { id: session.id },
      create: data,
      update: {
        ...data,
        updated_at: new Date(),
      },
    });
  }

  async getSession(sessionId: string): Promise<ProductImportSession> {
    const record = await this.prisma.productImportSession.findUnique({
      where: { id: sessionId },
    });
    if (!record) {
      throw new NotFoundException('Product import session not found');
    }

    return {
      id: record.id,
      file_name: record.file_name,
      raw_file_name: record.raw_file_name,
      status: record.status as any,
      progress: record.progress,
      error: record.error || undefined,
      headers: record.headers as any,
      mapping: record.mapping as any,
      rows: record.rows as any,
      items: record.items as any,
      summary: record.summary as any,
      commit_options: (record.commit_options as any) || undefined,
      commit_result: (record.commit_result as any) || undefined,
      created_at: record.created_at.toISOString(),
      updated_at: record.updated_at.toISOString(),
    };
  }

  async deleteSession(sessionId: string) {
    await this.prisma.productImportSession
      .delete({
        where: { id: sessionId },
      })
      .catch(() => {});
    await rm(this.sessionDir(sessionId), {
      recursive: true,
      force: true,
    }).catch(() => {});
  }

  async findExistingProductSkus(skus: string[]) {
    if (!skus.length) return new Set<string>();
    const products = await this.prisma.product.findMany({
      where: { sku: { in: skus }, is_deleted: false },
      select: { sku: true },
    });
    return new Set(
      products.map((product) => product.sku).filter(Boolean) as string[],
    );
  }

  async findExistingProductImportMatches(
    products: Array<{
      name?: string;
      sku?: string;
      slug?: string;
      barcode?: string;
    }>,
  ) {
    const filters = products.flatMap((product) => [
      ...(product.sku ? [{ sku: { equals: product.sku } }] : []),
      ...(product.barcode ? [{ barcode: { equals: product.barcode } }] : []),
      ...(product.slug ? [{ slug: { equals: product.slug } }] : []),
      ...(product.name
        ? [{ name: { equals: product.name, mode: 'insensitive' as const } }]
        : []),
    ]);

    if (!filters.length) return [];

    return this.prisma.product.findMany({
      where: {
        is_deleted: false,
        OR: filters,
      },
      select: {
        id: true,
        name: true,
        sku: true,
        slug: true,
        barcode: true,
      },
    });
  }

  async findExistingVariantSkus(skus: string[]) {
    if (!skus.length) return new Set<string>();
    const variants = await this.prisma.productVariant.findMany({
      where: { sku: { in: skus }, is_deleted: false },
      select: { sku: true },
    });
    return new Set(variants.map((variant) => variant.sku));
  }

  async findBrandByName(
    name: string,
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    return client.brand.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
    });
  }

  async findBrandById(
    id: string | undefined,
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    if (!id) return null;
    return client.brand.findFirst({ where: { id } });
  }

  async findOrCreateBrand(
    name: string | undefined,
    createMissing: boolean,
    client: Prisma.TransactionClient,
  ) {
    if (!name) return null;
    const existing = await this.findBrandByName(name, client);
    if (existing) return existing;
    if (!createMissing) return null;

    return client.brand.create({
      data: {
        name,
        slug: await this.uniqueBrandSlug(name, client),
        status: brand_status.ACTIVE,
      },
    });
  }

  async findCategoryByPath(
    path: string | undefined,
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    if (!path) return null;
    const names = this.splitPath(path);
    if (!names.length) return null;
    return client.category.findFirst({
      where: {
        name: { equals: names[names.length - 1], mode: 'insensitive' },
        is_deleted: false,
      },
      orderBy: { created_at: 'desc' },
    });
  }

  async findCategoryById(
    id: string | undefined,
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    if (!id) return null;
    return client.category.findFirst({
      where: { id, is_deleted: false },
    });
  }

  async findOrCreateCategoryPath(
    path: string | undefined,
    createMissing: boolean,
    client: Prisma.TransactionClient,
  ) {
    if (!path) return null;
    const names = this.splitPath(path);
    if (!names.length) return null;

    if (names.length === 1) {
      const existingByName = await client.category.findFirst({
        where: {
          name: { equals: names[0], mode: 'insensitive' },
          is_deleted: false,
        },
      });
      if (existingByName) return existingByName;
    }

    let parentId: string | null = null;
    let category: Category | null = null;

    for (const name of names) {
      category = await client.category.findFirst({
        where: {
          name: { equals: name, mode: 'insensitive' },
          parent_id: parentId,
          is_deleted: false,
        },
      });

      if (!category) {
        if (!createMissing) return null;
        category = await client.category.create({
          data: {
            name,
            slug: await this.uniqueCategorySlug(name, client),
            parent_id: parentId,
            is_active: true,
          },
        });
      }

      parentId = category.id;
    }

    return category;
  }

  async getDefaultTaxCategory(
    defaultTaxCategoryId?: string,
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    if (defaultTaxCategoryId) {
      return client.taxCategory.findFirst({
        where: { id: defaultTaxCategoryId, is_active: true },
      });
    }

    return client.taxCategory.findFirst({
      where: { is_default: true, is_active: true },
    });
  }

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  async createProductWithVariants(params: {
    item: ProductImportSession['items'][number];
    categoryId: string;
    categoryName?: string;
    taxCategoryId: string;
    brandId?: string;
    brandName?: string;
    mode: 'create_only' | 'upsert' | 'skip_existing';
    client: Prisma.TransactionClient;
  }) {
    const { item, client } = params;
    const productSku = this.cleanUniqueValue(item.product.sku);
    const productBarcode = this.cleanUniqueValue(item.product.barcode);
    const productSlug = this.cleanUniqueValue(item.product.slug);
    const connectedTags = await this.resolveProductTags(
      item.product.tags,
      item.product.tag_ids,
      client,
    );
    const existing = await client.product.findFirst({
      where: {
        OR: [
          { name: item.product.name },
          ...(productSku ? [{ sku: productSku }] : []),
          ...(productSlug ? [{ slug: productSlug }] : []),
          ...(productBarcode ? [{ barcode: productBarcode }] : []),
        ],
      },
    });

    if (existing && params.mode === 'skip_existing')
      return { action: 'skipped' as const, productId: existing.id };
    if (existing && (params.mode === 'create_only' || existing.is_deleted)) {
      return {
        action: 'failed' as const,
        field: this.productConflictField(item, existing),
        message: `Product "${item.product.name}" conflicts with an existing product`,
      };
    }

    const variantConflict = await this.findVariantUniqueConflict(
      item.variants,
      client,
    );
    if (
      variantConflict &&
      (params.mode !== 'upsert' || variantConflict.field === 'variant_barcode')
    ) {
      return {
        action: 'failed' as const,
        field: variantConflict.field,
        message: `Variant "${variantConflict.name}" conflicts with an existing ${variantConflict.field}`,
      };
    }

    const productData = {
      name: item.product.name,
      slug:
        existing?.slug ??
        (item.product.slug ||
          (await this.uniqueProductSlug(item.product.name, client))),
      sku: productSku,
      barcode: productBarcode,
      description: item.product.description,
      short_desc: item.product.short_desc,
      base_price: item.product.base_price ?? 0,
      sale_price: item.product.sale_price,
      wholesale_price: item.product.wholesale_price,
      cost_price: item.product.cost_price,
      ...(!existing || item.product.images.length > 0
        ? { images: item.product.images }
        : {}),
      weight: item.product.weight,
      is_physical: item.product.is_physical ?? true,
      length: item.product.length,
      width: item.product.width,
      height: item.product.height,
      parcel_type: item.product.parcel_type,
      is_liquid: item.product.is_liquid ?? false,
      is_big_size: item.product.is_big_size ?? false,
      is_flammable: item.product.is_flammable ?? false,
      no_free_shipping: item.product.no_free_shipping ?? false,
      quantity: item.product.quantity ?? 0,
      brand_id: params.brandId,
      brand_name: params.brandName,
      category_id: params.categoryId,
      category_name: params.categoryName ?? item.product.category_path,
      tax_category_id: params.taxCategoryId,
      status: item.product.status ?? product_status.ACTIVE,
      is_featured: item.product.is_featured ?? false,
    };

    const product = existing
      ? await client.product.update({
          where: { id: existing.id },
          data: productData,
        })
      : await client.product.create({ data: productData });

    if ((item.product.tags?.length ?? 0) > 0 || item.product.tag_ids?.length) {
      await client.product.update({
        where: { id: product.id },
        data: {
          tags: {
            set: [],
            connect: connectedTags,
          },
        },
      });
    }

    await client.inventory.upsert({
      where: { product_id: product.id },
      create: {
        product_id: product.id,
        product_name: product.name,
        quantity: item.product.quantity ?? 0,
        is_tracking: item.product.is_tracking ?? true,
        min_quantity: item.product.min_quantity ?? 0,
        warehouse_loc: item.product.warehouse_loc,
      },
      update: {
        product_name: product.name,
        quantity: item.product.quantity ?? 0,
        is_tracking: item.product.is_tracking ?? true,
        min_quantity: item.product.min_quantity ?? 0,
        warehouse_loc: item.product.warehouse_loc,
      },
    });

    for (const variant of item.variants) {
      if (!variant.sku) continue;
      const variantData = {
        product_id: product.id,
        name: variant.name,
        sku: variant.sku,
        barcode: this.cleanUniqueValue(variant.barcode),
        price: variant.price ?? item.product.base_price ?? 0,
        wholesale_price: variant.wholesale_price,
        cost_price: variant.cost_price,
        weight: variant.weight,
        length: variant.length,
        width: variant.width,
        height: variant.height,
        attributes: variant.attributes,
        image_url: variant.image_url,
        quantity: variant.quantity ?? 0,
        is_active: variant.is_active,
      };
      const savedVariant = await client.productVariant.upsert({
        where: { sku: variant.sku },
        create: variantData,
        update: variantData,
      });

      await client.inventory.upsert({
        where: { variant_id: savedVariant.id },
        create: {
          variant_id: savedVariant.id,
          product_name: product.name,
          variant_name: savedVariant.name,
          quantity: variant.quantity ?? 0,
          is_tracking: variant.is_tracking ?? true,
          min_quantity: variant.min_quantity ?? 0,
        },
        update: {
          product_name: product.name,
          variant_name: savedVariant.name,
          quantity: variant.quantity ?? 0,
          is_tracking: variant.is_tracking ?? true,
          min_quantity: variant.min_quantity ?? 0,
        },
      });
    }

    return {
      action: existing ? ('updated' as const) : ('created' as const),
      productId: product.id,
    };
  }

  async archiveProductsOutsideCatalog(
    keptProductIds: string[],
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    if (!keptProductIds.length) return 0;

    const productsToDelete = await client.product.findMany({
      where: {
        id: { notIn: keptProductIds },
        is_deleted: false,
      },
      select: {
        id: true,
      },
    });

    if (!productsToDelete.length) return 0;

    const deletedProductIds = productsToDelete.map((p) => p.id);

    // 1. Delete associated cart items
    await client.cartItem.deleteMany({
      where: { product_id: { in: deletedProductIds } },
    });

    // 2. Delete associated combo items
    await client.comboItem.deleteMany({
      where: { product_id: { in: deletedProductIds } },
    });

    // 3. Delete associated reviews
    await client.review.deleteMany({
      where: { product_id: { in: deletedProductIds } },
    });

    // 4. Update OrderItems referencing these products to set product_id to null
    await client.orderItem.updateMany({
      where: { product_id: { in: deletedProductIds } },
      data: { product_id: null },
    });

    // 5. Fetch and update OrderItems referencing any variants of these products to set variant_id to null
    const variants = await client.productVariant.findMany({
      where: { product_id: { in: deletedProductIds } },
      select: { id: true },
    });
    const variantIds = variants.map((v) => v.id);

    if (variantIds.length > 0) {
      await client.orderItem.updateMany({
        where: { variant_id: { in: variantIds } },
        data: { variant_id: null },
      });
    }

    // 6. Hard-delete the products (this will cascade delete variants, inventory, logs, and wish items)
    const deleteResult = await client.product.deleteMany({
      where: { id: { in: deletedProductIds } },
    });

    return deleteResult.count;
  }

  private cleanUniqueValue(value?: string | null) {
    const normalized = value?.trim();
    return normalized ? normalized : null;
  }

  private async resolveProductTags(
    names: string[] | undefined,
    ids: string[] | undefined,
    client: Prisma.TransactionClient,
  ) {
    const tagIds = new Set((ids ?? []).filter(Boolean));
    const tagNames = Array.from(
      new Set(
        (names ?? [])
          .map((name) => name.trim())
          .filter(Boolean)
          .map((name) => name.toLowerCase()),
      ),
    );

    if (tagIds.size) {
      const existingById = await client.tag.findMany({
        where: { id: { in: Array.from(tagIds) } },
        select: { id: true },
      });
      tagIds.clear();
      for (const tag of existingById) {
        tagIds.add(tag.id);
      }
    }

    for (const normalizedName of tagNames) {
      const existing = await client.tag.findFirst({
        where: { name: { equals: normalizedName, mode: 'insensitive' } },
      });
      if (existing) {
        tagIds.add(existing.id);
        continue;
      }

      const name = names?.find(
        (tagName) => tagName.trim().toLowerCase() === normalizedName,
      );
      if (!name) continue;

      const created = await client.tag.create({
        data: {
          name,
          slug: await this.uniqueTagSlug(name, client),
        },
        select: { id: true },
      });
      tagIds.add(created.id);
    }

    return Array.from(tagIds, (id) => ({ id }));
  }

  private productConflictField(
    item: ProductImportSession['items'][number],
    existing: {
      name: string;
      sku: string | null;
      slug: string;
      barcode: string | null;
    },
  ) {
    if (item.product.sku && existing.sku === item.product.sku) return 'sku';
    if (item.product.slug && existing.slug === item.product.slug) return 'slug';
    if (item.product.barcode && existing.barcode === item.product.barcode) {
      return 'barcode';
    }
    return 'name';
  }

  private async findVariantUniqueConflict(
    variants: ProductImportSession['items'][number]['variants'],
    client: Prisma.TransactionClient,
  ) {
    const uniqueValues = variants.flatMap((variant) => {
      const sku = this.cleanUniqueValue(variant.sku);
      const barcode = this.cleanUniqueValue(variant.barcode);
      return [
        ...(sku
          ? [{ field: 'variant_sku' as const, value: sku, name: variant.name }]
          : []),
        ...(barcode
          ? [
              {
                field: 'variant_barcode' as const,
                value: barcode,
                name: variant.name,
              },
            ]
          : []),
      ];
    });
    if (!uniqueValues.length) return null;

    const existingVariants = await client.productVariant.findMany({
      where: {
        OR: uniqueValues.map((uniqueValue) =>
          uniqueValue.field === 'variant_sku'
            ? { sku: uniqueValue.value }
            : { barcode: uniqueValue.value },
        ),
      },
      select: { sku: true, barcode: true },
    });

    for (const uniqueValue of uniqueValues) {
      const exists = existingVariants.some((variant) =>
        uniqueValue.field === 'variant_sku'
          ? variant.sku === uniqueValue.value
          : variant.barcode === uniqueValue.value,
      );
      if (exists) return uniqueValue;
    }

    return null;
  }

  private sessionDir(sessionId: string) {
    return join(this.importsRoot, sessionId);
  }

  private splitPath(path: string) {
    return path
      .split(/>|\/|,|\|/)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  private async uniqueBrandSlug(
    name: string,
    client: Prisma.TransactionClient,
  ) {
    return this.uniqueSlug(name, (slug) =>
      client.brand.findUnique({ where: { slug } }),
    );
  }

  private async uniqueCategorySlug(
    name: string,
    client: Prisma.TransactionClient,
  ) {
    return this.uniqueSlug(name, (slug) =>
      client.category.findUnique({ where: { slug } }),
    );
  }

  private async uniqueProductSlug(
    name: string,
    client: Prisma.TransactionClient,
  ) {
    return this.uniqueSlug(name, (slug) =>
      client.product.findUnique({ where: { slug } }),
    );
  }

  private async uniqueTagSlug(name: string, client: Prisma.TransactionClient) {
    return this.uniqueSlug(name, (slug) =>
      client.tag.findUnique({ where: { slug } }),
    );
  }

  private async uniqueSlug<T>(
    name: string,
    finder: (slug: string) => Promise<T | null>,
  ) {
    const base = toSlug(name);
    let slug = base;
    let index = 2;
    while (await finder(slug)) {
      slug = `${base}-${index}`;
      index += 1;
    }
    return slug;
  }
}

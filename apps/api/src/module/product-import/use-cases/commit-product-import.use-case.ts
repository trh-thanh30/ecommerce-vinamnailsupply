import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { GenerateProductSkuUseCase } from '../../product/use-cases/generate-sku.use-case';
import { HardDeleteProductUseCase } from '../../product/use-cases/hard-delete-product.use-case';
import { CommitProductImportDto } from '../dto/product-import.dto';
import { ProductImportCatalogRepository } from '../committing/product-import-catalog.repository';
import { CategoryPathConflictError } from '../category-path-conflict.error';
import { ProductImportSessionRepository } from '../session/product-import-session.repository';
import {
  ProductImportCommitResult,
  ProductImportSession,
} from '../types/product-import.types';
import { ConvertProductImportImagesUseCase } from './convert-product-import-images.use-case';
import { ProductImportCancelledError } from './product-import-cancelled.error';

const COMMIT_PROGRESS_UPDATE_INTERVAL = 10;

type ProductImportBrandLookup = Awaited<
  ReturnType<ProductImportCatalogRepository['findBrandById']>
>;
type ProductImportCategoryLookup = Awaited<
  ReturnType<ProductImportCatalogRepository['findCategoryById']>
>;

type ProductImportCommitLookupCache = {
  brands: Map<string, ProductImportBrandLookup>;
  categories: Map<string, ProductImportCategoryLookup>;
};

@Injectable()
export class CommitProductImportUseCase {
  constructor(
    private readonly sessionRepository: ProductImportSessionRepository,
    private readonly catalogRepository: ProductImportCatalogRepository,
    private readonly convertImages: ConvertProductImportImagesUseCase,
    private readonly generateSku: GenerateProductSkuUseCase,
    private readonly hardDeleteProduct: HardDeleteProductUseCase,
  ) {}

  async execute(
    sessionId: string,
    dto: CommitProductImportDto,
  ): Promise<ProductImportCommitResult> {
    const session = await this.sessionRepository.getSession(sessionId);
    this.throwIfCancelled(session.status);
    if (session.status !== 'ready' && session.status !== 'committing') {
      throw new BadRequestException('Import session is not ready to commit');
    }

    const selected = new Set(dto.selected_item_keys);
    const items = session.items.filter(
      (item) => selected.has(item.key) && item.status !== 'error',
    );

    if (!items.length) {
      throw new BadRequestException('No valid selected products to import');
    }

    const result: ProductImportCommitResult = {
      created: 0,
      updated: 0,
      skipped: 0,
      failed: 0,
      archived: 0,
      issues: [],
    };
    const committedProductIds = new Set<string>();
    const existingMatchIds = new Set<string>();
    const lookupCache: ProductImportCommitLookupCache = {
      brands: new Map(),
      categories: new Map(),
    };

    if (dto.replace_catalog) {
      const existingMatches =
        await this.catalogRepository.findExistingProductImportMatches(
          items.map((item) => ({
            name: item.product.name,
            sku: item.product.sku,
            slug: item.product.slug,
            barcode: item.product.barcode,
          })),
        );
      for (const p of existingMatches) {
        existingMatchIds.add(p.id);
      }
    }

    const taxCategory = await this.catalogRepository.getDefaultTaxCategory(
      dto.default_tax_category_id,
    );
    if (!taxCategory) {
      throw new BadRequestException(
        'A default active tax category is required before importing products',
      );
    }

    await this.sessionRepository.updateSessionProgress(session.id, {
      status: 'committing',
      progress: 8,
      error: undefined,
    });

    for (const [index, item] of items.entries()) {
      await this.assertNotCancelled(session.id);
      try {
        const imageResult = await this.convertImages.execute(item, {
          shouldCancel: async () => {
            const latestSession = await this.sessionRepository.getSession(
              session.id,
            );
            return latestSession.status === 'cancelled';
          },
        });
        await this.assertNotCancelled(session.id);
        result.issues.push(...imageResult.issues);

        await this.catalogRepository.transaction(async (tx) => {
          const itemToSave = await this.withGeneratedProductSku(
            imageResult.item,
            tx,
          );
          const brand = await this.resolveBrand(
            itemToSave,
            dto.create_missing_brand ?? false,
            tx,
            lookupCache,
          );
          const category = await this.resolveCategory(
            itemToSave,
            dto.create_missing_category ?? false,
            tx,
            lookupCache,
          );

          if (!category) {
            result.failed += 1;
            result.issues.push({
              level: 'error',
              code: 'category_not_found',
              message: `Category not found for "${item.product.name}"`,
              field: 'category_path',
            });
            return;
          }

          if (
            itemToSave.product.brand_name &&
            !brand &&
            !(dto.create_missing_brand ?? false)
          ) {
            result.issues.push({
              level: 'warning',
              code: 'brand_not_found',
              message: `Brand "${item.product.brand_name}" was not found and will be left empty`,
              field: 'brand_name',
            });
          }

          const saved = await this.catalogRepository.createProductWithVariants({
            item: itemToSave,
            categoryId: category.id,
            categoryName: category.name,
            taxCategoryId: taxCategory.id,
            brandId: brand?.id,
            brandName: brand?.name,
            mode: dto.mode ?? 'create_only',
            client: tx,
          });

          if (saved.action === 'created') result.created += 1;
          if (saved.action === 'updated') result.updated += 1;
          if (saved.action === 'skipped') result.skipped += 1;
          if (saved.productId) committedProductIds.add(saved.productId);
          if (saved.action === 'failed') {
            result.failed += 1;
            result.issues.push({
              level: 'error',
              code: 'existing_product',
              message:
                saved.message ??
                `Product "${item.product.name}" already exists`,
              field: saved.field ?? 'sku',
            });
          }
        });
      } catch (error) {
        if (error instanceof CategoryPathConflictError) {
          result.failed += 1;
          result.issues.push({
            level: 'error',
            code: 'category_path_mismatch',
            message: error.message,
            field: 'category_path',
          });
        } else if (!this.isUniqueConstraintError(error)) {
          throw error;
        } else {
          result.failed += 1;
          result.issues.push({
            level: 'error',
            code: 'unique_constraint',
            message: this.uniqueConstraintMessage(item.product.name, error),
            field: this.uniqueConstraintField(error),
          });
        }
      }

      const committedItemCount = index + 1;
      if (this.shouldPersistCommitProgress(committedItemCount, items.length)) {
        await this.sessionRepository.updateSessionProgress(session.id, {
          status: 'committing',
          progress: this.commitProgress(committedItemCount, items.length),
          error: undefined,
        });
      }
    }

    await this.assertNotCancelled(session.id);

    if (dto.replace_catalog) {
      const keptProductIds = new Set<string>([
        ...existingMatchIds,
        ...committedProductIds,
      ]);
      const deletedProductIds =
        await this.catalogRepository.findProductIdsOutsideCatalog(
          Array.from(keptProductIds),
        );
      result.archived =
        await this.hardDeleteProduct.executeMany(deletedProductIds);
    }

    await this.sessionRepository.saveSession({
      ...session,
      status: 'committed',
      progress: 100,
      commit_result: result,
      updated_at: new Date().toISOString(),
    });

    return result;
  }

  private isUniqueConstraintError(
    error: unknown,
  ): error is Prisma.PrismaClientKnownRequestError {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }

  private uniqueConstraintField(error: unknown) {
    if (!this.isUniqueConstraintError(error)) return 'unknown';
    const target = error.meta?.target;
    if (Array.isArray(target)) return target.join(',');
    return typeof target === 'string' ? target : 'unknown';
  }

  private uniqueConstraintMessage(productName: string, error: unknown) {
    const field = this.uniqueConstraintField(error);
    return `Product "${productName}" conflicts with an existing unique value (${field})`;
  }

  private commitProgress(done: number, total: number) {
    if (total <= 0) return 100;
    const commitStart = 8;
    const commitEnd = 90;
    return Math.min(
      commitEnd,
      Math.max(
        commitStart,
        Math.round(commitStart + (done / total) * (commitEnd - commitStart)),
      ),
    );
  }

  private shouldPersistCommitProgress(done: number, total: number) {
    return done === total || done % COMMIT_PROGRESS_UPDATE_INTERVAL === 0;
  }

  private async withGeneratedProductSku(
    item: ProductImportSession['items'][number],
    tx: Prisma.TransactionClient,
  ) {
    if (item.product.sku?.trim()) return item;

    return {
      ...item,
      product: {
        ...item.product,
        sku: await this.generateSku.generateSkuWithTransaction(tx),
      },
    };
  }

  private async resolveBrand(
    item: ProductImportSession['items'][number],
    createMissing: boolean,
    tx: Prisma.TransactionClient,
    cache: ProductImportCommitLookupCache,
  ) {
    const brandId = item.product.brand_id?.trim();
    if (brandId) {
      return this.cachedBrandLookup(cache, `id:${brandId}`, () =>
        this.catalogRepository.findBrandById(brandId, tx),
      );
    }

    const brandNameKey = this.normalizeLookupKey(item.product.brand_name);
    if (!brandNameKey) return null;

    return this.cachedBrandLookup(
      cache,
      `name:${brandNameKey}:create:${createMissing}`,
      () =>
        this.catalogRepository.findOrCreateBrand(
          item.product.brand_name,
          createMissing,
          tx,
        ),
    );
  }

  private async resolveCategory(
    item: ProductImportSession['items'][number],
    createMissing: boolean,
    tx: Prisma.TransactionClient,
    cache: ProductImportCommitLookupCache,
  ) {
    const categoryId = item.product.category_id?.trim();
    if (categoryId) {
      return this.cachedCategoryLookup(cache, `id:${categoryId}`, () =>
        this.catalogRepository.findCategoryById(categoryId, tx),
      );
    }

    const categoryPathKey = this.normalizeLookupKey(item.product.category_path);
    if (!categoryPathKey) return null;

    return this.cachedCategoryLookup(
      cache,
      `path:${categoryPathKey}:create:${createMissing}`,
      () =>
        this.catalogRepository.findOrCreateCategoryPath(
          item.product.category_path,
          createMissing,
          tx,
        ),
    );
  }

  private async cachedBrandLookup(
    cache: ProductImportCommitLookupCache,
    key: string,
    lookup: () => Promise<ProductImportBrandLookup>,
  ) {
    if (cache.brands.has(key)) return cache.brands.get(key) ?? null;

    const value = await lookup();
    cache.brands.set(key, value);
    return value;
  }

  private async cachedCategoryLookup(
    cache: ProductImportCommitLookupCache,
    key: string,
    lookup: () => Promise<ProductImportCategoryLookup>,
  ) {
    if (cache.categories.has(key)) {
      return cache.categories.get(key) ?? null;
    }

    const value = await lookup();
    cache.categories.set(key, value);
    return value;
  }

  private normalizeLookupKey(value?: string) {
    return value?.trim().toLowerCase() || undefined;
  }

  private async assertNotCancelled(sessionId: string) {
    const session = await this.sessionRepository.getSession(sessionId);
    this.throwIfCancelled(session.status);
  }

  private throwIfCancelled(status: string) {
    if (status === 'cancelled') {
      throw new ProductImportCancelledError();
    }
  }
}

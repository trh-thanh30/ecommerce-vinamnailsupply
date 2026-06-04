import { Injectable } from '@nestjs/common';
import { ProductImportCatalogRepository } from '../committing/product-import-catalog.repository';
import {
  ProductImportDraftItem,
  ProductImportIssue,
  ProductImportItemStatus,
} from '../types/product-import.types';

@Injectable()
export class ProductImportValidator {
  constructor(
    private readonly catalogRepository: ProductImportCatalogRepository,
  ) {}

  async validate(items: ProductImportDraftItem[]) {
    const variantSkus = items
      .flatMap((item) => item.variants.map((variant) => variant.sku))
      .filter(Boolean) as string[];
    const existingProducts =
      await this.catalogRepository.findExistingProductImportMatches(
        items.map((item) => ({
          name: item.product.name,
          sku: item.product.sku,
          slug: item.product.slug,
          barcode: item.product.barcode,
        })),
      );
    const existingVariantSkus =
      await this.catalogRepository.findExistingVariantSkus(variantSkus);
    const seenSkus = new Map<string, number>();

    return items.map((item) => {
      const errors: ProductImportIssue[] = [];
      const warnings: ProductImportIssue[] = [];

      if (!item.product.name) {
        errors.push(
          this.issue('missing_name', 'Product name is required', 'name'),
        );
      }
      if (item.product.base_price === undefined) {
        errors.push(
          this.issue('missing_price', 'Base price is required', 'base_price'),
        );
      }
      if (!item.product.category_path) {
        warnings.push(
          this.warning(
            'missing_category',
            'Category is missing and must be mapped or auto-created',
            'category_path',
          ),
        );
      }
      const existingProduct = this.findExistingProduct(item, existingProducts);
      if (existingProduct) {
        warnings.push(
          this.warning(
            'existing_product',
            this.existingProductMessage(item, existingProduct),
            existingProduct.field,
          ),
        );
      }

      this.trackDuplicateSku(item.product.sku, seenSkus, warnings);

      for (const variant of item.variants) {
        if (!variant.sku) {
          errors.push(
            this.issue(
              'missing_variant_sku',
              `Variant "${variant.name}" is missing SKU`,
              'variant_sku',
              variant.row_number,
            ),
          );
        }
        if (variant.sku && existingVariantSkus.has(variant.sku)) {
          warnings.push(
            this.issue(
              'existing_variant_sku',
              `Variant SKU "${variant.sku}" already exists`,
              'variant_sku',
              variant.row_number,
            ),
          );
        }
        this.trackDuplicateSku(
          variant.sku,
          seenSkus,
          warnings,
          variant.row_number,
        );
        if (variant.price === undefined) {
          warnings.push(
            this.issue(
              'missing_variant_price',
              `Variant "${variant.name}" will use product base price`,
              'variant_price',
              variant.row_number,
            ),
          );
        }
      }

      const status: ProductImportItemStatus = errors.length
        ? 'error'
        : warnings.length
          ? 'warning'
          : 'valid';
      return {
        ...item,
        status,
        errors,
        warnings,
        selected: !errors.length && item.selected,
      };
    });
  }

  private trackDuplicateSku(
    sku: string | undefined,
    seen: Map<string, number>,
    warnings: ProductImportIssue[],
    row?: number,
  ) {
    if (!sku) return;
    const count = seen.get(sku) ?? 0;
    if (count > 0) {
      warnings.push(
        this.issue(
          'duplicate_sku_in_file',
          `SKU "${sku}" appears multiple times in this file`,
          'sku',
          row,
        ),
      );
    }
    seen.set(sku, count + 1);
  }

  private findExistingProduct(
    item: ProductImportDraftItem,
    existingProducts: Array<{
      id: string;
      name: string;
      sku: string | null;
      slug: string;
      barcode: string | null;
    }>,
  ) {
    const product = item.product;
    const normalizedName = product.name.trim().toLowerCase();

    for (const existing of existingProducts) {
      if (product.sku && existing.sku === product.sku) {
        return { ...existing, field: 'sku' };
      }
      if (product.barcode && existing.barcode === product.barcode) {
        return { ...existing, field: 'barcode' };
      }
      if (product.slug && existing.slug === product.slug) {
        return { ...existing, field: 'slug' };
      }
      if (
        normalizedName &&
        existing.name.trim().toLowerCase() === normalizedName
      ) {
        return { ...existing, field: 'name' };
      }
    }

    return null;
  }

  private existingProductMessage(
    item: ProductImportDraftItem,
    existing: {
      name: string;
      sku: string | null;
      barcode: string | null;
      slug: string;
      field: string;
    },
  ) {
    const value =
      existing.field === 'sku'
        ? item.product.sku
        : existing.field === 'barcode'
          ? item.product.barcode
          : existing.field === 'slug'
            ? item.product.slug
            : item.product.name;

    return `Already exists in database (${existing.field}: ${value}). Import will update it when Duplicate handling includes "Update existing".`;
  }

  private issue(
    code: string,
    message: string,
    field?: string,
    row?: number,
  ): ProductImportIssue {
    return { level: 'error', code, message, field, row };
  }

  private warning(
    code: string,
    message: string,
    field?: string,
    row?: number,
  ): ProductImportIssue {
    return { level: 'warning', code, message, field, row };
  }
}

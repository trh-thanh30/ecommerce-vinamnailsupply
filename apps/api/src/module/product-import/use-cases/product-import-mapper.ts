import { Injectable } from '@nestjs/common';
import {
  ProductImportColumnMapping,
  ProductImportDraftItem,
  ProductImportRawRow,
  ProductImportSession,
  ProductImportSummary,
} from '../types/product-import.types';

@Injectable()
export class ProductImportMapper {
  inferMapping(headers: string[]): ProductImportColumnMapping {
    const pick = (...candidates: string[]) =>
      candidates.find((candidate) => headers.includes(candidate));

    return {
      product_key: pick('product_id', 'handle', 'url', 'product_url'),
      name: pick('title', 'name', 'product_name'),
      slug: pick('slug', 'handle'),
      sku: pick('sku'),
      brand_name: pick('vendor', 'brand', 'brand_name'),
      category_path: pick(
        'category',
        'categories',
        'category_path',
        'product_type',
      ),
      description: pick('description_html', 'description'),
      short_desc: pick('short_description', 'short_desc'),
      base_price: pick('price', 'base_price'),
      sale_price: pick('compare_at_price', 'sale_price'),
      wholesale_price: pick('wholesale_price'),
      cost_price: pick('cost_price'),
      quantity: pick('quantity', 'stock', 'inventory_stock'),
      main_image: pick('main_image', 'image', 'image_url'),
      gallery_images: pick('gallery_images', 'images'),
      tags: pick('tags'),
      variant_key: pick('variant_id'),
      variant_name: pick('variant_title'),
      variant_sku: pick('variant_sku'),
      variant_price: pick('variant_price'),
      option1_name: headers.includes('option1')
        ? undefined
        : pick('option1_name'),
      option1_value: pick('option1', 'option1_value', 'size'),
      option2_name: headers.includes('option2')
        ? undefined
        : pick('option2_name'),
      option2_value: pick('option2', 'option2_value'),
      option3_name: headers.includes('option3')
        ? undefined
        : pick('option3_name'),
      option3_value: pick('option3', 'option3_value'),
    };
  }

  mapRows(
    rows: ProductImportRawRow[],
    mapping: ProductImportColumnMapping,
  ): ProductImportDraftItem[] {
    const grouped = new Map<string, ProductImportDraftItem>();

    for (const row of rows) {
      const productKey =
        this.read(row, mapping.product_key) ||
        this.read(row, mapping.sku) ||
        `row_${row.row_number}`;
      const key = this.safeKey(productKey);
      const existing = grouped.get(key);
      const product = {
        name: this.readText(row, mapping.name),
        slug: this.read(row, mapping.slug) || undefined,
        sku: this.read(row, mapping.sku) || undefined,
        brand_name: this.readText(row, mapping.brand_name) || undefined,
        category_path: this.readText(row, mapping.category_path) || undefined,
        description:
          this.readText(row, mapping.description, {
            allowAngleBrackets: false,
          }) || undefined,
        short_desc:
          this.readText(row, mapping.short_desc, {
            allowAngleBrackets: false,
          }) || undefined,
        base_price: this.toNumber(this.read(row, mapping.base_price)),
        sale_price: this.toNumber(this.read(row, mapping.sale_price)),
        wholesale_price: this.toNumber(this.read(row, mapping.wholesale_price)),
        cost_price: this.toNumber(this.read(row, mapping.cost_price)),
        quantity: this.toInt(this.read(row, mapping.quantity)),
        images: this.imageList(
          this.read(row, mapping.main_image),
          this.read(row, mapping.gallery_images),
        ),
        tags: this.textList(this.read(row, mapping.tags)),
      };

      const item: ProductImportDraftItem = existing ?? {
        key,
        row_numbers: [],
        selected: false,
        status: 'valid',
        product,
        variants: [],
        errors: [],
        warnings: [],
      };

      item.row_numbers.push(row.row_number);
      item.product = {
        ...item.product,
        ...Object.fromEntries(
          Object.entries(product).filter(([, value]) => {
            if (Array.isArray(value)) return value.length > 0;
            return value !== undefined && value !== '';
          }),
        ),
      };

      const variant = this.mapVariant(row, mapping);
      if (variant) item.variants.push(variant);

      grouped.set(key, item);
    }

    return Array.from(grouped.values());
  }

  summarize(
    session: Pick<ProductImportSession, 'rows' | 'items'>,
  ): ProductImportSummary {
    return {
      total_rows: session.rows.length,
      total_products: session.items.length,
      selected_products: session.items.filter((item) => item.selected).length,
      valid_products: session.items.filter((item) => item.status === 'valid')
        .length,
      warning_products: session.items.filter(
        (item) => item.status === 'warning',
      ).length,
      error_products: session.items.filter((item) => item.status === 'error')
        .length,
    };
  }

  private mapVariant(
    row: ProductImportRawRow,
    mapping: ProductImportColumnMapping,
  ) {
    const variantKey = this.read(row, mapping.variant_key);
    const variantName = this.readText(row, mapping.variant_name);
    const options = this.variantOptions(row, mapping);
    const variantSku = this.read(row, mapping.variant_sku);
    const hasVariant = Boolean(
      variantKey || variantName || variantSku || Object.keys(options).length,
    );
    if (!hasVariant) return null;

    return {
      key: this.safeKey(variantKey || variantSku || `${row.row_number}`),
      row_number: row.row_number,
      name:
        variantName ||
        Object.values(options).join(' - ') ||
        this.readText(row, mapping.name),
      sku: variantSku || this.read(row, mapping.sku) || undefined,
      price:
        this.toNumber(this.read(row, mapping.variant_price)) ??
        this.toNumber(this.read(row, mapping.base_price)),
      attributes: options,
      image_url: this.read(row, mapping.main_image) || undefined,
      quantity: this.toInt(this.read(row, mapping.quantity)),
      is_active: true,
    };
  }

  private variantOptions(
    row: ProductImportRawRow,
    mapping: ProductImportColumnMapping,
  ) {
    const options: Record<string, string> = {};
    this.addOption(
      options,
      this.readText(row, mapping.option1_name) || 'Option 1',
      this.readText(row, mapping.option1_value),
    );
    this.addOption(
      options,
      this.readText(row, mapping.option2_name) || 'Option 2',
      this.readText(row, mapping.option2_value),
    );
    this.addOption(
      options,
      this.readText(row, mapping.option3_name) || 'Option 3',
      this.readText(row, mapping.option3_value),
    );
    return options;
  }

  private addOption(
    options: Record<string, string>,
    name: string,
    value: string,
  ) {
    if (!value || value.toLowerCase() === 'default title') return;
    options[name] = value;
  }

  private read(row: ProductImportRawRow, column?: string) {
    if (!column) return '';
    return row.values[column]?.trim() ?? '';
  }

  private readText(
    row: ProductImportRawRow,
    column?: string,
    options?: { allowAngleBrackets?: boolean },
  ) {
    return this.decodeHtmlEntities(this.read(row, column), options);
  }

  private decodeHtmlEntities(
    value: string,
    options: { allowAngleBrackets?: boolean } = {},
  ) {
    if (!value.includes('&')) return value;
    const allowAngleBrackets = options.allowAngleBrackets ?? true;

    let decoded = value;
    for (let index = 0; index < 5; index += 1) {
      const next = decoded
        .replace(/&#(\d+);/g, (_match, code: string) =>
          this.decodeCodePoint(Number(code), _match, allowAngleBrackets),
        )
        .replace(/&#x([0-9a-f]+);/gi, (_match, code: string) =>
          this.decodeCodePoint(parseInt(code, 16), _match, allowAngleBrackets),
        )
        .replace(/&apos;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, allowAngleBrackets ? '<' : '&lt;')
        .replace(/&gt;/g, allowAngleBrackets ? '>' : '&gt;');

      if (next === decoded) break;
      decoded = next;
    }

    return decoded;
  }

  private decodeCodePoint(
    codePoint: number,
    fallback: string,
    allowAngleBrackets: boolean,
  ) {
    if (!Number.isInteger(codePoint) || codePoint < 0 || codePoint > 0x10ffff) {
      return fallback;
    }
    if (!allowAngleBrackets && (codePoint === 60 || codePoint === 62)) {
      return fallback;
    }

    try {
      return String.fromCodePoint(codePoint);
    } catch {
      return fallback;
    }
  }

  private safeKey(value: string) {
    return (
      value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'item'
    );
  }

  private toNumber(value: string) {
    if (!value) return undefined;
    const normalized = value.replace(/[£$,]/g, '').trim();
    const numeric = Number(normalized);
    return Number.isFinite(numeric) ? numeric : undefined;
  }

  private toInt(value: string) {
    const numeric = this.toNumber(value);
    return numeric === undefined ? undefined : Math.max(0, Math.floor(numeric));
  }

  private list(value: string) {
    return value
      ? value
          .split(/[|,;]/)
          .map((item) => item.trim())
          .filter(Boolean)
      : [];
  }

  private textList(value: string) {
    return this.list(this.decodeHtmlEntities(value));
  }

  private imageList(mainImage: string, galleryImages: string) {
    return Array.from(
      new Set([mainImage, ...this.list(galleryImages)].filter(Boolean)),
    );
  }
}

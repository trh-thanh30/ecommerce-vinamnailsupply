import { product_status } from '@prisma/client';
import dayjs from 'dayjs';
import { ExcelColumn } from '../interfaces/excel-column.interface';
import {
  DATE_COLUMN_STYLE,
  INDEX_COLUMN_STYLE,
  STATUS_COLUMN_STYLE,
} from '../presets/default-styles';

export interface ProductExportRow {
  name: string;
  sku?: string | null;
  barcode?: string | null;
  category_name?: string | null;
  category_path?: string | null;
  brand_name?: string | null;
  base_price: string | number;
  sale_price?: string | number | null;
  wholesale_price?: string | number | null;
  cost_price?: string | number | null;
  quantity?: number | null;
  sold_count?: number | null;
  view_count?: number | null;
  weight?: string | number | null;
  length?: string | number | null;
  width?: string | number | null;
  height?: string | number | null;
  parcel_type?: string | null;
  is_physical?: boolean | null;
  is_liquid?: boolean | null;
  is_big_size?: boolean | null;
  is_flammable?: boolean | null;
  no_free_shipping?: boolean | null;
  status: product_status;
  is_featured?: boolean | null;
  avg_rating?: string | number | null;
  created_at: Date;
  updated_at: Date;
  images?: string[] | null;
  tags?: { name: string }[] | null;
  category?: { slug: string } | null;
  brand?: { slug: string } | null;
  tax_category?: { name: string; code: string; rate: string | number } | null;
  inventory?: {
    warehouse_loc?: string | null;
    min_quantity?: number | null;
    is_tracking?: boolean | null;
  } | null;
  variants?: { name: string; sku: string; is_active: boolean }[] | null;
  review_count?: number | null;
}

export const AVAILABLE_COLUMNS: Record<
  string,
  ExcelColumn<ProductExportRow>
> = {
  name: {
    header: 'name',
    key: 'name',
    width: 42,
    alignment: { vertical: 'middle', wrapText: true },
  },
  sku: {
    header: 'sku',
    key: 'sku',
    width: 18,
    style: INDEX_COLUMN_STYLE,
    valueFormatter: (row) => row.sku ?? '—',
  },
  barcode: {
    header: 'barcode',
    key: 'barcode',
    width: 18,
    style: INDEX_COLUMN_STYLE,
    valueFormatter: (row) => row.barcode ?? '—',
  },
  category_name: {
    header: 'category_name',
    key: 'category_name',
    width: 25,
    valueFormatter: (row) => row.category_name ?? '—',
  },
  category_path: {
    header: 'category_path',
    key: 'category_path',
    width: 36,
    alignment: { vertical: 'middle', wrapText: true },
    valueFormatter: (row) => row.category_path ?? row.category_name ?? 'â€”',
  },
  brand_name: {
    header: 'brand_name',
    key: 'brand_name',
    width: 25,
    valueFormatter: (row) => row.brand_name ?? '—',
  },
  base_price: {
    header: 'base_price',
    key: 'base_price',
    width: 18,
    numFmt: '#,##0',
    alignment: { horizontal: 'right', vertical: 'middle' },
    valueFormatter: (row) => Number(row.base_price),
  },
  sale_price: {
    header: 'sale_price',
    key: 'sale_price',
    width: 18,
    numFmt: '#,##0',
    alignment: { horizontal: 'right', vertical: 'middle' },
    valueFormatter: (row) =>
      row.sale_price != null ? Number(row.sale_price) : '—',
  },
  wholesale_price: {
    header: 'wholesale_price',
    key: 'wholesale_price',
    width: 18,
    numFmt: '#,##0',
    alignment: { horizontal: 'right', vertical: 'middle' },
    valueFormatter: (row) =>
      row.wholesale_price != null ? Number(row.wholesale_price) : '—',
  },
  cost_price: {
    header: 'cost_price',
    key: 'cost_price',
    width: 18,
    numFmt: '#,##0',
    alignment: { horizontal: 'right', vertical: 'middle' },
    valueFormatter: (row) =>
      row.cost_price != null ? Number(row.cost_price) : '—',
  },
  quantity: {
    header: 'quantity',
    key: 'quantity',
    width: 12,
    numFmt: '#,##0',
    alignment: { horizontal: 'right', vertical: 'middle' },
  },
  sold_count: {
    header: 'sold_count',
    key: 'sold_count',
    width: 12,
    numFmt: '#,##0',
    alignment: { horizontal: 'right', vertical: 'middle' },
  },
  view_count: {
    header: 'view_count',
    key: 'view_count',
    width: 12,
    numFmt: '#,##0',
    alignment: { horizontal: 'right', vertical: 'middle' },
  },
  weight: {
    header: 'weight',
    key: 'weight',
    width: 12,
    numFmt: '0.00',
    alignment: { horizontal: 'right', vertical: 'middle' },
    valueFormatter: (row) => (row.weight != null ? Number(row.weight) : '—'),
  },
  length: {
    header: 'length',
    key: 'length',
    width: 12,
    numFmt: '0.0',
    alignment: { horizontal: 'right', vertical: 'middle' },
    valueFormatter: (row) => (row.length != null ? Number(row.length) : '—'),
  },
  width: {
    header: 'width',
    key: 'width',
    width: 12,
    numFmt: '0.0',
    alignment: { horizontal: 'right', vertical: 'middle' },
    valueFormatter: (row) => (row.width != null ? Number(row.width) : '—'),
  },
  height: {
    header: 'height',
    key: 'height',
    width: 12,
    numFmt: '0.0',
    alignment: { horizontal: 'right', vertical: 'middle' },
    valueFormatter: (row) => (row.height != null ? Number(row.height) : '—'),
  },
  parcel_type: {
    header: 'parcel_type',
    key: 'parcel_type',
    width: 14,
    valueFormatter: (row) => row.parcel_type ?? '—',
  },
  is_physical: {
    header: 'is_physical',
    key: 'is_physical',
    width: 12,
    style: INDEX_COLUMN_STYLE,
    valueFormatter: (row) => (row.is_physical ? 'true' : 'false'),
  },
  is_liquid: {
    header: 'is_liquid',
    key: 'is_liquid',
    width: 12,
    style: INDEX_COLUMN_STYLE,
    valueFormatter: (row) => (row.is_liquid ? 'true' : 'false'),
  },
  is_big_size: {
    header: 'is_big_size',
    key: 'is_big_size',
    width: 12,
    style: INDEX_COLUMN_STYLE,
    valueFormatter: (row) => (row.is_big_size ? 'true' : 'false'),
  },
  is_flammable: {
    header: 'is_flammable',
    key: 'is_flammable',
    width: 12,
    style: INDEX_COLUMN_STYLE,
    valueFormatter: (row) => (row.is_flammable ? 'true' : 'false'),
  },
  no_free_shipping: {
    header: 'no_free_shipping',
    key: 'no_free_shipping',
    width: 15,
    style: INDEX_COLUMN_STYLE,
    valueFormatter: (row) => (row.no_free_shipping ? 'true' : 'false'),
  },
  status: {
    header: 'status',
    key: 'status',
    width: 14,
    style: STATUS_COLUMN_STYLE,
    valueFormatter: (row) => row.status,
  },
  is_featured: {
    header: 'is_featured',
    key: 'is_featured',
    width: 12,
    style: INDEX_COLUMN_STYLE,
    valueFormatter: (row) => (row.is_featured ? 'true' : 'false'),
  },
  avg_rating: {
    header: 'avg_rating',
    key: 'avg_rating',
    width: 13,
    numFmt: '0.0',
    alignment: { horizontal: 'center', vertical: 'middle' },
  },
  created_at: {
    header: 'created_at',
    key: 'created_at',
    width: 20,
    style: DATE_COLUMN_STYLE,
    valueFormatter: (row) =>
      dayjs(row.created_at).format('YYYY-MM-DD HH:mm:ss'),
  },
  updated_at: {
    header: 'updated_at',
    key: 'updated_at',
    width: 20,
    style: DATE_COLUMN_STYLE,
    valueFormatter: (row) =>
      dayjs(row.updated_at).format('YYYY-MM-DD HH:mm:ss'),
  },
  main_image: {
    header: 'main_image',
    key: 'main_image',
    width: 55,
    alignment: { vertical: 'middle', wrapText: true },
    valueFormatter: (row) => row.images?.[0] ?? '—',
  },
  gallery_images: {
    header: 'gallery_images',
    key: 'gallery_images',
    width: 70,
    alignment: { vertical: 'middle', wrapText: true },
    valueFormatter: (row) => row.images?.slice(1).join(' | ') || '—',
  },
  tags: {
    header: 'tags',
    key: 'tags',
    width: 25,
    valueFormatter: (row) => {
      if (row.tags && Array.isArray(row.tags)) {
        return row.tags.map((t) => t.name).join(', ') || '—';
      }
      return '—';
    },
  },
  category_slug: {
    header: 'category_slug',
    key: 'category_slug',
    width: 25,
    valueFormatter: (row) => row.category?.slug ?? '—',
  },
  brand_slug: {
    header: 'brand_slug',
    key: 'brand_slug',
    width: 25,
    valueFormatter: (row) => row.brand?.slug ?? '—',
  },
  tax_category_name: {
    header: 'tax_category_name',
    key: 'tax_category_name',
    width: 25,
    valueFormatter: (row) => row.tax_category?.name ?? '—',
  },
  tax_category_code: {
    header: 'tax_category_code',
    key: 'tax_category_code',
    width: 18,
    style: INDEX_COLUMN_STYLE,
    valueFormatter: (row) => row.tax_category?.code ?? '—',
  },
  tax_category_rate: {
    header: 'tax_category_rate',
    key: 'tax_category_rate',
    width: 15,
    numFmt: '0.00"%"',
    alignment: { horizontal: 'right', vertical: 'middle' },
    valueFormatter: (row) =>
      row.tax_category?.rate != null ? Number(row.tax_category.rate) : '—',
  },
  warehouse_loc: {
    header: 'warehouse_loc',
    key: 'warehouse_loc',
    width: 22,
    valueFormatter: (row) => row.inventory?.warehouse_loc ?? '—',
  },
  inventory_min_quantity: {
    header: 'inventory_min_quantity',
    key: 'inventory_min_quantity',
    width: 22,
    numFmt: '#,##0',
    alignment: { horizontal: 'right', vertical: 'middle' },
    valueFormatter: (row) =>
      row.inventory?.min_quantity != null
        ? Number(row.inventory.min_quantity)
        : '—',
  },
  inventory_is_tracking: {
    header: 'inventory_is_tracking',
    key: 'inventory_is_tracking',
    width: 20,
    style: INDEX_COLUMN_STYLE,
    valueFormatter: (row) =>
      row.inventory?.is_tracking != null
        ? row.inventory.is_tracking
          ? 'true'
          : 'false'
        : '—',
  },
  variants_count: {
    header: 'variants_count',
    key: 'variants_count',
    width: 15,
    numFmt: '#,##0',
    alignment: { horizontal: 'right', vertical: 'middle' },
    valueFormatter: (row) => (row.variants ? row.variants.length : 0),
  },
  variants_list: {
    header: 'variants_list',
    key: 'variants_list',
    width: 45,
    alignment: { vertical: 'middle', wrapText: true },
    valueFormatter: (row) => {
      if (row.variants && Array.isArray(row.variants)) {
        return (
          row.variants.map((v) => `${v.name} (${v.sku})`).join(', ') || '—'
        );
      }
      return '—';
    },
  },
  review_count: {
    header: 'review_count',
    key: 'review_count',
    width: 15,
    numFmt: '#,##0',
    alignment: { horizontal: 'right', vertical: 'middle' },
    valueFormatter: (row) => row.review_count ?? 0,
  },
};

export const DEFAULT_EXPORT_FIELDS = [
  'name',
  'sku',
  'category_path',
  'brand_name',
  'base_price',
  'quantity',
  'status',
  'created_at',
];

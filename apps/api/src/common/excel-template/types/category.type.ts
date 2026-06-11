import dayjs from 'dayjs';
import { ExcelColumn } from '../interfaces/excel-column.interface';
import {
  DATE_COLUMN_STYLE,
  INDEX_COLUMN_STYLE,
  STATUS_COLUMN_STYLE,
} from '../presets/default-styles';

export type CategoryExportRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  category_tree: string;
  parent: { name: string } | null;
  sort_order: number;
  is_active: boolean;
  _count: { products: number; children: number };
  created_at: Date;
};

export const CATEGORY_COLUMNS: ExcelColumn<CategoryExportRow>[] = [
  {
    header: 'index',
    key: '__index__',
    width: 8,
    alignment: {
      horizontal: 'center',
      vertical: 'middle',
    },
    valueFormatter: (_, index) => index + 1,
  },
  {
    header: 'name',
    key: 'name',
    width: 35,
    alignment: { vertical: 'middle', wrapText: true },
  },
  {
    header: 'slug',
    key: 'slug',
    width: 35,
    alignment: { vertical: 'middle' },
  },
  {
    header: 'parent_name',
    key: 'parent_name',
    width: 30,
    valueFormatter: (row) => row.parent?.name ?? '—',
  },
  {
    header: 'category_tree',
    key: 'category_tree',
    width: 45,
    alignment: { vertical: 'middle', wrapText: true },
    valueFormatter: (row) => row.category_tree,
  },
  {
    header: 'description',
    key: 'description',
    width: 50,
    alignment: { vertical: 'middle', wrapText: true },
    valueFormatter: (row) => row.description ?? '—',
  },
  {
    header: 'image_url',
    key: 'image_url',
    width: 60,
    alignment: { vertical: 'middle', wrapText: true },
    valueFormatter: (row) => row.image_url ?? '',
  },
  {
    header: 'is_active',
    key: 'is_active',
    width: 14,
    style: STATUS_COLUMN_STYLE,
    valueFormatter: (row) => (row.is_active ? 'true' : 'false'),
  },
  {
    header: 'sort_order',
    key: 'sort_order',
    width: 12,
    numFmt: '#,##0',
    alignment: {
      horizontal: 'center',
      vertical: 'middle',
    },
  },
  {
    header: 'children_count',
    key: 'children_count',
    width: 14,
    numFmt: '#,##0',
    alignment: {
      horizontal: 'center',
      vertical: 'middle',
    },
    style: INDEX_COLUMN_STYLE,
    valueFormatter: (row) => row._count.children,
  },
  {
    header: 'products_count',
    key: 'products_count',
    width: 14,
    numFmt: '#,##0',
    alignment: { horizontal: 'right', vertical: 'middle' },
    valueFormatter: (row) => row._count.products,
  },
  {
    header: 'created_at',
    key: 'created_at',
    width: 20,
    style: DATE_COLUMN_STYLE,
    valueFormatter: (row) =>
      dayjs(row.created_at).format('YYYY-MM-DD HH:mm:ss'),
  },
];

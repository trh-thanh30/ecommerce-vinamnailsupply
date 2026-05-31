import { brand_status } from '@prisma/client';
import dayjs from 'dayjs';
import { ExcelColumn } from '../interfaces/excel-column.interface';
import {
  DATE_COLUMN_STYLE,
  INDEX_COLUMN_STYLE,
  STATUS_COLUMN_STYLE,
} from '../presets/default-styles';

export type BrandExportRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  status: brand_status;
  _count: { products: number };
  created_at: Date;
};

export const BRAND_STATUS_LABEL: Record<brand_status, string> = {
  [brand_status.ACTIVE]: 'Hoạt động',
  [brand_status.INACTIVE]: 'Ngừng hoạt động',
};

export const BRAND_COLUMNS: ExcelColumn<BrandExportRow>[] = [
  {
    header: 'index',
    key: '__index__',
    width: 8,
    alignment: { horizontal: 'center', vertical: 'middle' },
    valueFormatter: (_, index) => index + 1,
  },
  {
    header: 'name',
    key: 'name',
    width: 35,
    alignment: { vertical: 'middle' },
  },
  {
    header: 'slug',
    key: 'slug',
    width: 35,
    alignment: { vertical: 'middle' },
  },
  {
    header: 'description',
    key: 'description',
    width: 50,
    alignment: { vertical: 'middle', wrapText: true },
    valueFormatter: (row) => row.description ?? '—',
  },
  {
    header: 'logo_url',
    key: 'logo_url',
    width: 40,
    alignment: { vertical: 'middle' },
    valueFormatter: (row) => row.logo_url ?? '—',
  },
  {
    header: 'status',
    key: 'status',
    width: 18,
    style: STATUS_COLUMN_STYLE,
    valueFormatter: (row) => row.status,
  },
  {
    header: 'products_count',
    key: 'products_count',
    width: 14,
    numFmt: '#,##0',
    alignment: { horizontal: 'right', vertical: 'middle' },
    style: INDEX_COLUMN_STYLE,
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

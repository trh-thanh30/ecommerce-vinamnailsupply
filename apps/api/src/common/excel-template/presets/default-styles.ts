import type ExcelJS from 'exceljs';

/**
 * Style mặc định cho header row.
 * Nền xanh Blue-600, chữ trắng, in đậm, căn giữa.
 */
export const DEFAULT_HEADER_STYLE: Partial<ExcelJS.Style> = {
  font: {
    bold: true,
    color: { argb: 'FFFFFFFF' },
    size: 11,
    name: 'Calibri',
  },
  fill: {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: '60A5FA' }, // Blue-400
  },
  alignment: {
    horizontal: 'center',
    vertical: 'middle',
    wrapText: true,
  },
  border: {
    bottom: { style: 'thin', color: { argb: 'FF93C5FD' } }, // Blue-300
    right: { style: 'thin', color: { argb: 'FF1E40AF' } }, // Blue-800
  },
};

/**
 * Style mặc định cho data rows (màu trắng).
 */
export const DEFAULT_ROW_STYLE: Partial<ExcelJS.Style> = {
  font: {
    size: 10,
    name: 'Calibri',
  },
  alignment: {
    vertical: 'middle',
    wrapText: false,
  },
};

/**
 * Style mặc định cho data rows xen kẽ (màu Slate-50, nhạt).
 */
export const DEFAULT_ALT_ROW_STYLE: Partial<ExcelJS.Style> = {
  font: {
    size: 10,
    name: 'Calibri',
  },
  fill: {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF1F5F9' }, // Slate-100
  },
  alignment: {
    vertical: 'middle',
    wrapText: false,
  },
};

/**
 * Style cho STT column (căn giữa, nền header nhạt hơn).
 */
export const INDEX_COLUMN_STYLE: Partial<ExcelJS.Style> = {
  alignment: {
    horizontal: 'center',
    vertical: 'middle',
  },
};

/**
 * Style cho currency column (căn phải, format số).
 */
export const CURRENCY_COLUMN_STYLE: Partial<ExcelJS.Style> = {
  alignment: {
    horizontal: 'right',
    vertical: 'middle',
  },
  numFmt: '#,##0',
};

/**
 * Style cho date column (căn giữa).
 */
export const DATE_COLUMN_STYLE: Partial<ExcelJS.Style> = {
  alignment: {
    horizontal: 'center',
    vertical: 'middle',
  },
};

/**
 * Style cho status/badge column (căn giữa).
 */
export const STATUS_COLUMN_STYLE: Partial<ExcelJS.Style> = {
  alignment: {
    horizontal: 'center',
    vertical: 'middle',
  },
};

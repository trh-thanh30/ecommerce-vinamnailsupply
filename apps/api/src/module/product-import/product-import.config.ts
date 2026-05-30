import { registerAs } from '@nestjs/config';

const DEFAULT_PRODUCT_IMPORT_MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const DEFAULT_PRODUCT_IMPORT_MAX_ROWS = 500;

function readPositiveInteger(value: string | undefined, fallback: number) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export const productImportConfig = registerAs('productImport', () => ({
  maxFileSizeBytes: readPositiveInteger(
    process.env.PRODUCT_IMPORT_MAX_FILE_SIZE_BYTES,
    DEFAULT_PRODUCT_IMPORT_MAX_FILE_SIZE_BYTES,
  ),
  maxRows: readPositiveInteger(
    process.env.PRODUCT_IMPORT_MAX_ROWS,
    DEFAULT_PRODUCT_IMPORT_MAX_ROWS,
  ),
}));

export type ProductImportConfig = ReturnType<typeof productImportConfig>;

export function productImportMaxFileSizeMessage(config: ProductImportConfig) {
  const maxSizeMb = config.maxFileSizeBytes / 1024 / 1024;
  return Number.isInteger(maxSizeMb)
    ? `Excel file must be ${maxSizeMb}MB or smaller`
    : `Excel file must be ${config.maxFileSizeBytes} bytes or smaller`;
}

export function productImportMaxRowsMessage(config: ProductImportConfig) {
  return `Import file contains more than ${config.maxRows} rows. The maximum allowed limit is ${config.maxRows} rows.`;
}

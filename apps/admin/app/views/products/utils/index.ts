import { ProductImportDraftItem } from '@/app/features/product-import/api/product-import.api';

function statusVariant(status: ProductImportDraftItem['status']) {
  if (status === 'valid') return 'success';
  if (status === 'warning') return 'warning';
  return 'error';
}

function hasExistingProductWarning(item: ProductImportDraftItem) {
  return item.warnings.some((warning) => warning.code === 'existing_product');
}

function formatImportStatus(
  statusOrItem: ProductImportDraftItem['status'] | ProductImportDraftItem,
) {
  if (typeof statusOrItem === 'object') {
    if (statusOrItem.status === 'error') return 'Error';
    if (statusOrItem.resolved_error && hasExistingProductWarning(statusOrItem)) {
      return 'Resolved · Existing';
    }
    if (statusOrItem.resolved_error) return 'Resolved';
    if (statusOrItem.manually_edited && hasExistingProductWarning(statusOrItem)) {
      return 'Edited · Existing';
    }
    if (statusOrItem.manually_edited) return 'Edited';
    if (hasExistingProductWarning(statusOrItem)) return 'Existing';
    return formatImportStatus(statusOrItem.status);
  }

  switch (statusOrItem) {
    case 'valid':
      return 'Valid';
    case 'warning':
      return 'Warning';
    case 'error':
      return 'Error';
    default:
      return statusOrItem;
  }
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message;
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message?: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message;
  }
  return fallback;
}

export { formatImportStatus, getErrorMessage, hasExistingProductWarning, statusVariant };

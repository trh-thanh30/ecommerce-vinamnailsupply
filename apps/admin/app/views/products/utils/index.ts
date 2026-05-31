import { ProductImportDraftItem } from '@/app/features/product-import/api/product-import.api';

function statusVariant(status: ProductImportDraftItem['status']) {
  if (status === 'valid') return 'success';
  if (status === 'warning') return 'warning';
  return 'error';
}

function formatImportStatus(status: ProductImportDraftItem['status']) {
  switch (status) {
    case 'valid':
      return 'Valid';
    case 'warning':
      return 'Warning';
    case 'error':
      return 'Error';
    default:
      return status;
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

export { formatImportStatus, getErrorMessage, statusVariant };

export class ProductImportCancelledError extends Error {
  constructor(message = 'Product import session was cancelled') {
    super(message);
    this.name = 'ProductImportCancelledError';
  }
}

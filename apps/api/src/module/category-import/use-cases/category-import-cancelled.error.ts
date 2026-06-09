export class CategoryImportCancelledError extends Error {
  constructor(message = 'Category import session was cancelled') {
    super(message);
    this.name = 'CategoryImportCancelledError';
  }
}

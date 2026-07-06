export class CategoryPathConflictError extends Error {
  constructor(
    readonly categoryName: string,
    readonly importedPath: string,
    readonly existingPath: string,
  ) {
    super(
      `Category "${categoryName}" currently exists at "${existingPath}", but the import expects "${importedPath}"`,
    );
    this.name = 'CategoryPathConflictError';
  }
}

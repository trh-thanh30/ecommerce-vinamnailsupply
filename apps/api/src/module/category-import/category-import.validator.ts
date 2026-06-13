import { Injectable } from '@nestjs/common';
import { ImportIssue } from 'app/common/importing/import.types';
import { toSlug } from 'common/helpers/string.util';
import { CategoryImportCatalogRepository } from './committing/category-import-catalog.repository';
import { CategoryImportDraftItem, CategoryImportMode } from './types';

@Injectable()
export class CategoryImportValidator {
  constructor(
    private readonly catalogRepository: CategoryImportCatalogRepository,
  ) {}

  async validate(
    items: CategoryImportDraftItem[],
    mode: CategoryImportMode = 'create_only',
  ) {
    const existingCategories =
      await this.catalogRepository.findExistingCategories();
    const existingByName = new Map(
      existingCategories.map((category) => [
        category.name.trim().toLowerCase(),
        category,
      ]),
    );
    const existingBySlug = new Map(
      existingCategories.map((category) => [category.slug, category]),
    );
    const seenNames = new Map<string, number>();
    const seenSlugs = new Map<string, number>();

    return items.map((item) => {
      const errors: ImportIssue[] = [];
      const warnings: ImportIssue[] = [];
      const name = item.category.name.trim();
      const slug = item.category.slug?.trim() || toSlug(name);

      if (!name) {
        errors.push(
          this.error(
            'missing_name',
            'Category name is required',
            'name',
            item.row_number,
          ),
        );
      }

      this.trackDuplicate(name.toLowerCase(), seenNames, warnings, {
        code: 'duplicate_name_in_file',
        message: `Category "${name}" appears multiple times in this file`,
        field: 'name',
        row: item.row_number,
      });
      this.trackDuplicate(slug, seenSlugs, warnings, {
        code: 'duplicate_slug_in_file',
        message: `Slug "${slug}" appears multiple times in this file`,
        field: 'slug',
        row: item.row_number,
      });

      const existing =
        existingBySlug.get(slug) ?? existingByName.get(name.toLowerCase());
      if (existing && mode === 'create_only') {
        warnings.push(
          this.warning(
            'existing_category',
            `Category already exists (${existing.name}). Commit with Update existing to update it.`,
            'name',
            item.row_number,
          ),
        );
      }

      if (
        item.category.image_url &&
        !/^https?:\/\//i.test(item.category.image_url)
      ) {
        warnings.push(
          this.warning(
            'relative_image_url',
            'Image URL is not absolute; storefront rendering depends on Next image configuration.',
            'image_url',
            item.row_number,
          ),
        );
      }

      return {
        ...item,
        category: { ...item.category, slug },
        errors,
        warnings,
        selected: !errors.length && item.selected,
        status: errors.length ? 'error' : warnings.length ? 'warning' : 'valid',
      } satisfies CategoryImportDraftItem;
    });
  }

  private trackDuplicate(
    key: string,
    seen: Map<string, number>,
    warnings: ImportIssue[],
    issue: Omit<ImportIssue, 'level'>,
  ) {
    if (!key) return;
    const count = seen.get(key) ?? 0;
    if (count > 0) {
      warnings.push({ level: 'warning', ...issue });
    }
    seen.set(key, count + 1);
  }

  private error(
    code: string,
    message: string,
    field?: string,
    row?: number,
  ): ImportIssue {
    return { level: 'error', code, message, field, row };
  }

  private warning(
    code: string,
    message: string,
    field?: string,
    row?: number,
  ): ImportIssue {
    return { level: 'warning', code, message, field, row };
  }
}

import { Injectable } from '@nestjs/common';
import { ImportRawRow } from 'app/common/importing/import.types';
import {
  CategoryImportColumnMapping,
  CategoryImportDraftItem,
  CategoryImportSession,
  CategoryImportSummary,
} from './types';

@Injectable()
export class CategoryImportMapper {
  inferMapping(headers: string[]): CategoryImportColumnMapping {
    const pick = (...candidates: string[]) =>
      candidates.find((candidate) => headers.includes(candidate));

    return {
      category_key: pick('id', 'category_id', 'category_key', 'handle'),
      name: pick('name', 'category_name', 'title'),
      slug: pick('slug', 'handle'),
      parent_path: pick('parent', 'parent_name', 'parent_path'),
      full_path: pick(
        'path',
        'full_path',
        'category_path',
        'category_tree',
        'categories',
        'pattern',
        'patern',
      ),
      description: pick('description', 'short_description', 'desc'),
      image_url: pick('image', 'image_url', 'thumbnail', 'thumbnail_url'),
      sort_order: pick('sort_order', 'order', 'position'),
      is_active: pick('is_active', 'active', 'status'),
    };
  }

  mapRows(
    rows: ImportRawRow[],
    mapping: CategoryImportColumnMapping,
  ): CategoryImportDraftItem[] {
    return rows.map((row) => {
      const fullPath = this.readText(row, mapping.full_path);
      const pathParts = this.pathParts(fullPath);
      const inferredName = pathParts.at(-1);
      const inferredParentPath = pathParts.slice(0, -1).join(' > ');
      const name = this.readText(row, mapping.name) || inferredName || '';
      const parentPath =
        this.readText(row, mapping.parent_path) || inferredParentPath;
      const keySource =
        this.read(row, mapping.category_key) ||
        fullPath ||
        this.read(row, mapping.slug) ||
        name ||
        `row_${row.row_number}`;

      return {
        key: this.safeKey(keySource),
        row_number: row.row_number,
        selected: true,
        status: 'valid',
        category: {
          name,
          slug: this.read(row, mapping.slug) || undefined,
          parent_path: parentPath || undefined,
          full_path: fullPath || undefined,
          description: this.readText(row, mapping.description) || undefined,
          image_url: this.read(row, mapping.image_url) || undefined,
          sort_order: this.toInt(this.read(row, mapping.sort_order)),
          is_active: this.toBoolean(this.read(row, mapping.is_active)),
        },
        errors: [],
        warnings: [],
      };
    });
  }

  summarize(
    session: Pick<CategoryImportSession, 'rows' | 'items'>,
  ): CategoryImportSummary {
    return {
      total_rows: session.rows.length,
      total_categories: session.items.length,
      selected_categories: session.items.filter((item) => item.selected).length,
      valid_categories: session.items.filter((item) => item.status === 'valid')
        .length,
      warning_categories: session.items.filter(
        (item) => item.status === 'warning',
      ).length,
      error_categories: session.items.filter((item) => item.status === 'error')
        .length,
    };
  }

  private read(row: ImportRawRow, column?: string) {
    if (!column) return '';
    const value = row.values[column]?.trim() ?? '';
    return this.isEmptyPlaceholder(value) ? '' : value;
  }

  private readText(row: ImportRawRow, column?: string) {
    return this.decodeHtmlEntities(this.read(row, column));
  }

  private pathParts(value: string) {
    return value
      .split(/\s*(?:>|\/|\||,|;)\s*/g)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  private toInt(value: string) {
    if (!value) return undefined;
    const number = Number(value.replace(/,/g, ''));
    return Number.isInteger(number) ? number : undefined;
  }

  private toBoolean(value: string) {
    const normalized = value.trim().toLowerCase();
    if (!normalized) return undefined;
    if (['true', 'yes', 'y', '1', 'active', 'published'].includes(normalized)) {
      return true;
    }
    if (
      ['false', 'no', 'n', '0', 'inactive', 'draft', 'hidden'].includes(
        normalized,
      )
    ) {
      return false;
    }
    return undefined;
  }

  private safeKey(value: string) {
    return (
      value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '') || `category_${Date.now()}`
    );
  }

  private isEmptyPlaceholder(value: string) {
    return ['-', '—', 'n/a', 'na', 'null', 'undefined'].includes(
      value.trim().toLowerCase(),
    );
  }

  private decodeHtmlEntities(value: string) {
    if (!value.includes('&')) return value;
    return value
      .replace(/&apos;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');
  }
}

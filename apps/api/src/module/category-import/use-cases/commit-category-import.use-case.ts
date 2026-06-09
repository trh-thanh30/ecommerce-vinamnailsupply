import { BadRequestException, Injectable } from '@nestjs/common';
import { ImportIssue } from 'app/common/importing/import.types';
import { toSlug } from 'common/helpers/string.util';
import { CategoryImportCatalogRepository } from '../committing/category-import-catalog.repository';
import { CommitCategoryImportDto } from '../dto/category-import.dto';
import { CategoryImportSessionRepository } from '../session/category-import-session.repository';
import {
  CategoryImportCommitOptions,
  CategoryImportCommitResult,
  CategoryImportDraftItem,
  CategoryImportSession,
} from '../types';
import { CategoryImportCancelledError } from './category-import-cancelled.error';

@Injectable()
export class CommitCategoryImportUseCase {
  constructor(
    private readonly sessionRepository: CategoryImportSessionRepository,
    private readonly catalogRepository: CategoryImportCatalogRepository,
  ) {}

  async execute(
    sessionId: string,
    dto: CommitCategoryImportDto,
    onProgress?: (progress: number) => Promise<void>,
  ) {
    const session = await this.sessionRepository.getSession(sessionId);
    this.throwIfCancelled(session.status);
    if (
      session.status !== 'ready' &&
      session.status !== 'committing' &&
      session.status !== 'committed'
    ) {
      throw new BadRequestException('Category import session is not ready');
    }

    const options: CategoryImportCommitOptions = {
      selected_item_keys: dto.selected_item_keys,
      mode: dto.mode ?? 'create_only',
      create_missing_parents: dto.create_missing_parents ?? true,
    };
    const selected = new Set(options.selected_item_keys);
    const selectedItems = session.items
      .filter((item) => item.status !== 'error' && selected.has(item.key))
      .sort(
        (a, b) =>
          this.catalogRepository.pathDepth(a) -
          this.catalogRepository.pathDepth(b),
      );

    const result = await this.commitItems(
      sessionId,
      selectedItems,
      options,
      onProgress,
    );
    const next: CategoryImportSession = {
      ...session,
      status: result.failed > 0 ? 'ready' : 'committed',
      progress: 100,
      commit_options: options,
      commit_result: result,
      updated_at: new Date().toISOString(),
    };
    await this.sessionRepository.saveSession(next);
    return next;
  }

  private async assertNotCancelled(sessionId: string) {
    const session = await this.sessionRepository.getSession(sessionId);
    this.throwIfCancelled(session.status);
  }

  private throwIfCancelled(status: CategoryImportSession['status']) {
    if (status === 'cancelled') {
      throw new CategoryImportCancelledError();
    }
  }

  private async commitItems(
    sessionId: string,
    items: CategoryImportDraftItem[],
    options: CategoryImportCommitOptions,
    onProgress?: (progress: number) => Promise<void>,
  ): Promise<CategoryImportCommitResult> {
    const result: CategoryImportCommitResult = {
      created: 0,
      updated: 0,
      skipped: 0,
      failed: 0,
      issues: [],
    };

    const total = items.length;
    let processed = 0;

    for (const item of items) {
      await this.assertNotCancelled(sessionId);
      try {
        const existing =
          await this.catalogRepository.findExistingCategory(item);
        if (existing && options.mode === 'skip_existing') {
          result.skipped += 1;
          continue;
        }
        if (existing && options.mode === 'create_only') {
          result.skipped += 1;
          result.issues.push(
            this.warning(
              'existing_category_skipped',
              `Skipped existing category "${item.category.name}"`,
              'name',
              item.row_number,
            ),
          );
          continue;
        }

        const parentId = await this.resolveParentId(item, options, result);
        if (item.category.parent_path && parentId === undefined) {
          result.failed += 1;
          continue;
        }

        const data = {
          name: item.category.name.trim(),
          slug: item.category.slug?.trim() || toSlug(item.category.name),
          description: item.category.description ?? null,
          parent_id: parentId ?? null,
          sort_order: item.category.sort_order ?? 0,
          is_active: item.category.is_active ?? true,
        };

        if (existing) {
          await this.catalogRepository.updateCategory(existing.id, {
            ...data,
            ...(item.category.image_url !== undefined
              ? { image_url: item.category.image_url }
              : {}),
          });
          result.updated += 1;
        } else {
          await this.catalogRepository.createCategory({
            ...data,
            image_url: item.category.image_url ?? null,
          });
          result.created += 1;
        }
      } catch (error) {
        result.failed += 1;
        result.issues.push(
          this.error(
            'commit_failed',
            error instanceof Error
              ? error.message
              : 'Failed to commit category',
            'name',
            item.row_number,
          ),
        );
      } finally {
        processed += 1;
        if (onProgress && total > 0) {
          await onProgress(Math.round((processed / total) * 100));
        }
      }
    }

    return result;
  }

  private async resolveParentId(
    item: CategoryImportDraftItem,
    options: CategoryImportCommitOptions,
    result: CategoryImportCommitResult,
  ) {
    const parentPath = item.category.parent_path?.trim();
    if (!parentPath) return null;

    const parent = await this.catalogRepository.findCategoryByPath(parentPath);
    if (parent) return parent.id;

    if (!options.create_missing_parents) {
      result.issues.push(
        this.error(
          'missing_parent',
          `Parent path "${parentPath}" does not exist`,
          'parent_path',
          item.row_number,
        ),
      );
      return undefined;
    }

    return this.catalogRepository.ensureParentPath(parentPath);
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

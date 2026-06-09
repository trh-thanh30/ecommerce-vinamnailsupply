import { InjectQueue } from '@nestjs/bullmq';
import { BadRequestException, Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { CommitCategoryImportDto } from '../dto/category-import.dto';
import { CategoryImportSessionRepository } from '../session/category-import-session.repository';
import { CategoryImportCommitOptions } from '../types';
import {
  CATEGORY_IMPORT_COMMIT_JOB_ID,
  CategoryImportCommitJobData,
} from './category-import-jobs';

@Injectable()
export class QueueCategoryImportCommitUseCase {
  constructor(
    private readonly repository: CategoryImportSessionRepository,
    @InjectQueue('category-import')
    private readonly categoryImportQueue: Queue<CategoryImportCommitJobData>,
  ) {}

  async execute(sessionId: string, dto: CommitCategoryImportDto) {
    const session = await this.repository.getSession(sessionId);
    if (session.status !== 'ready') {
      throw new BadRequestException('Import session is not ready to commit');
    }

    const now = new Date().toISOString();
    const commitOptions: CategoryImportCommitOptions = {
      selected_item_keys: dto.selected_item_keys,
      mode: dto.mode ?? 'create_only',
      create_missing_parents: dto.create_missing_parents ?? true,
    };

    const selected = new Set(commitOptions.selected_item_keys);
    const hasSelectedItems = session.items.some(
      (item) => selected.has(item.key) && item.status !== 'error',
    );
    if (!hasSelectedItems) {
      throw new BadRequestException('No valid selected categories to import');
    }

    const nextSession = {
      ...session,
      status: 'committing' as const,
      progress: 0,
      error: undefined,
      commit_options: commitOptions,
      commit_result: undefined,
      updated_at: now,
    };

    await this.repository.saveSession(nextSession);
    await this.categoryImportQueue.add(
      'commit',
      {
        sessionId,
        selected_item_keys: commitOptions.selected_item_keys,
        mode: commitOptions.mode,
        create_missing_parents: commitOptions.create_missing_parents,
      },
      { jobId: CATEGORY_IMPORT_COMMIT_JOB_ID(sessionId) },
    );

    return nextSession;
  }
}

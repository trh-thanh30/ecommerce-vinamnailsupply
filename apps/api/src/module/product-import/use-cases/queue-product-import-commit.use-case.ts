import { InjectQueue } from '@nestjs/bullmq';
import { BadRequestException, Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { CommitProductImportDto } from '../dto/product-import.dto';
import { ProductImportSessionRepository } from '../session/product-import-session.repository';
import {
  ProductImportCommitOptions,
  ProductImportJobData,
} from '../types/product-import.types';
import { PRODUCT_IMPORT_COMMIT_JOB_ID } from './product-import-jobs';

@Injectable()
export class QueueProductImportCommitUseCase {
  constructor(
    private readonly repository: ProductImportSessionRepository,
    @InjectQueue('product-import')
    private readonly productImportQueue: Queue<ProductImportJobData>,
  ) {}

  async execute(sessionId: string, dto: CommitProductImportDto) {
    const session = await this.repository.getSession(sessionId);
    if (session.status !== 'ready') {
      throw new BadRequestException('Import session is not ready to commit');
    }

    const now = new Date().toISOString();
    const commitOptions: ProductImportCommitOptions = {
      selected_item_keys: dto.selected_item_keys,
      mode: dto.mode ?? 'create_only',
      create_missing_brand: dto.create_missing_brand ?? false,
      create_missing_category: dto.create_missing_category ?? false,
      replace_catalog: dto.replace_catalog ?? false,
      default_tax_category_id: dto.default_tax_category_id,
      commit_started_at: now,
    };
    const selected = new Set(commitOptions.selected_item_keys);
    const hasSelectedItems = session.items.some(
      (item) => selected.has(item.key) && item.status !== 'error',
    );
    if (!hasSelectedItems) {
      throw new BadRequestException('No valid selected products to import');
    }

    const nextSession = {
      ...session,
      status: 'committing' as const,
      progress: 0,
      error: undefined,
      commit_options: commitOptions,
      commit_result: undefined,
      commit_started_at: now,
      updated_at: now,
    };

    await this.repository.saveSession(nextSession);
    await this.productImportQueue.add(
      'commit',
      {
        type: 'commit',
        sessionId,
        dto: commitOptions,
      },
      { jobId: PRODUCT_IMPORT_COMMIT_JOB_ID(sessionId) },
    );

    return nextSession;
  }
}

import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { ProductImportSessionRepository } from '../repository/product-import-session.repository';
import { ProductImportJobData } from '../types/product-import.types';
import {
  PRODUCT_IMPORT_COMMIT_JOB_ID,
  PRODUCT_IMPORT_PARSE_JOB_ID,
} from './product-import-jobs';

@Injectable()
export class CancelProductImportSessionUseCase {
  constructor(
    private readonly repository: ProductImportSessionRepository,
    @InjectQueue('product-import')
    private readonly productImportQueue: Queue<ProductImportJobData>,
  ) {}

  async execute(sessionId: string) {
    const session = await this.repository.getSession(sessionId);

    if (session.status === 'committed' || session.status === 'cancelled') {
      return session;
    }

    await this.removeQueuedJob(PRODUCT_IMPORT_PARSE_JOB_ID(sessionId));
    await this.removeQueuedJob(PRODUCT_IMPORT_COMMIT_JOB_ID(sessionId));

    const nextSession = {
      ...session,
      status: 'cancelled' as const,
      progress: session.progress,
      error: 'Import cancelled by user',
      updated_at: new Date().toISOString(),
    };

    await this.repository.saveSession(nextSession);
    return nextSession;
  }

  private async removeQueuedJob(jobId: string) {
    const job = await this.productImportQueue.getJob(jobId);
    if (!job) return;

    const state = await job.getState();
    if (state === 'active') return;

    await job.remove();
  }
}

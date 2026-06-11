import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { CategoryImportSessionRepository } from '../session/category-import-session.repository';
import {
  CategoryImportCommitJobData,
  CATEGORY_IMPORT_COMMIT_JOB_ID,
} from './category-import-jobs';

@Injectable()
export class CancelCategoryImportSessionUseCase {
  constructor(
    private readonly repository: CategoryImportSessionRepository,
    @InjectQueue('category-import')
    private readonly categoryImportQueue: Queue<CategoryImportCommitJobData>,
  ) {}

  async execute(sessionId: string) {
    const session = await this.repository.getSession(sessionId);

    if (session.status === 'committed' || session.status === 'cancelled') {
      return session;
    }

    await this.removeQueuedJob(CATEGORY_IMPORT_COMMIT_JOB_ID(sessionId));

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
    const job = await this.categoryImportQueue.getJob(jobId);
    if (!job) return;

    const state = await job.getState();
    if (state === 'active') return;

    await job.remove();
  }
}

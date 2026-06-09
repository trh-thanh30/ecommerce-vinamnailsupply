import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { CategoryImportSessionRepository } from './session/category-import-session.repository';
import { CategoryImportCommitJobData } from './use-cases/category-import-jobs';
import { CommitCategoryImportUseCase } from './use-cases/commit-category-import.use-case';
import { CategoryImportCancelledError } from './use-cases/category-import-cancelled.error';

@Processor('category-import', { concurrency: 2 })
export class CategoryImportProcessor extends WorkerHost {
  constructor(
    private readonly commitUseCase: CommitCategoryImportUseCase,
    private readonly sessionRepository: CategoryImportSessionRepository,
  ) {
    super();
  }

  async process(job: Job<CategoryImportCommitJobData>) {
    try {
      await job.updateProgress(5);

      const { sessionId, selected_item_keys, mode, create_missing_parents } =
        job.data;

      await this.commitUseCase.execute(
        sessionId,
        {
          selected_item_keys,
          mode,
          create_missing_parents,
        },
        async (progress) => {
          await job.updateProgress(progress);

          // Also save progress in the database so that polling client sees it
          try {
            const session = await this.sessionRepository.getSession(sessionId);
            await this.sessionRepository.saveSession({
              ...session,
              progress,
              updated_at: new Date().toISOString(),
            });
          } catch (dbErr) {
            // Ignore DB log failures during progress updates to prevent job termination
            console.error('Failed to update progress in database:', dbErr);
          }
        },
      );

      await job.updateProgress(100);
    } catch (error) {
      if (error instanceof CategoryImportCancelledError) {
        return;
      }
      try {
        const session = await this.sessionRepository.getSession(
          job.data.sessionId,
        );
        await this.sessionRepository.saveSession({
          ...session,
          status: 'failed',
          error:
            error instanceof Error
              ? error.message
              : 'Category import commit failed',
          progress: 100,
          updated_at: new Date().toISOString(),
        });
      } catch (dbErr) {
        // Ignore DB update errors on failure
        console.error('Failed to update progress in database:', dbErr);
      }
      throw error;
    }
  }
}

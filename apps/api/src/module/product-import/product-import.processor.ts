import { Processor, WorkerHost } from '@nestjs/bullmq';
import { ProductImportJobData } from 'app/module/product-import/types/product-import.types';
import { Job } from 'bullmq';
import { ProductImportService } from './services/product-import.service';
import { ProductImportCancelledError } from './use-cases/product-import-cancelled.error';

@Processor('product-import', { concurrency: 2 })
export class ProductImportProcessor extends WorkerHost {
  constructor(private readonly productImportService: ProductImportService) {
    super();
  }

  async process(job: Job<ProductImportJobData>) {
    try {
      if (job.data.type === 'commit') {
        await job.updateProgress(5);
        await this.productImportService.commitSession(
          job.data.sessionId,
          job.data.dto,
        );
        await job.updateProgress(100);
        return;
      }

      await job.updateProgress(10);
      await this.productImportService.processSession(job.data.sessionId);
      await job.updateProgress(100);
    } catch (error) {
      if (error instanceof ProductImportCancelledError) {
        return;
      }
      await this.productImportService.failSession(
        job.data.sessionId,
        error instanceof Error ? error.message : 'Product import job failed',
      );
      throw error;
    }
  }
}

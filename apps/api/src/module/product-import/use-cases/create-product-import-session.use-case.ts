import { InjectQueue } from '@nestjs/bullmq';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Queue } from 'bullmq';
import { ProductImportSessionRepository } from '../repository/product-import-session.repository';
import { ProductImportJobData } from '../types/product-import.types';
import {
  productImportConfig,
  productImportMaxFileSizeMessage,
} from '../product-import.config';
import { ProductImportMapper } from './product-import-mapper';
import { PRODUCT_IMPORT_PARSE_JOB_ID } from './product-import-jobs';

@Injectable()
export class CreateProductImportSessionUseCase {
  constructor(
    private readonly mapper: ProductImportMapper,
    private readonly repository: ProductImportSessionRepository,
    @Inject(productImportConfig.KEY)
    private readonly config: ConfigType<typeof productImportConfig>,
    @InjectQueue('product-import')
    private readonly productImportQueue: Queue<ProductImportJobData>,
  ) {}

  async execute(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Excel file is required');
    }
    if (file.size && file.size > this.config.maxFileSizeBytes) {
      throw new BadRequestException(
        productImportMaxFileSizeMessage(this.config),
      );
    }

    const sessionId = this.repository.createSessionId();
    const now = new Date().toISOString();
    const rawFileName = await this.repository.saveRawFile(
      sessionId,
      file.originalname,
      file.buffer,
    );
    const session = {
      id: sessionId,
      file_name: file.originalname,
      raw_file_name: rawFileName,
      created_at: now,
      updated_at: now,
      status: 'queued' as const,
      progress: 0,
      headers: [],
      mapping: {},
      rows: [],
      items: [],
      summary: this.mapper.summarize({ rows: [], items: [] }),
    };

    await this.repository.saveSession(session);
    await this.productImportQueue.add(
      'parse',
      { type: 'parse', sessionId },
      { jobId: PRODUCT_IMPORT_PARSE_JOB_ID(sessionId) },
    );
    return session;
  }
}

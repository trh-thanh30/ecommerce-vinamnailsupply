import { InjectQueue } from '@nestjs/bullmq';
import { BadRequestException, Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { ProductImportSessionRepository } from '../repository/product-import-session.repository';
import { ProductImportJobData } from '../types/product-import.types';
import { ProductImportMapper } from './product-import-mapper';

@Injectable()
export class CreateProductImportSessionUseCase {
  constructor(
    private readonly mapper: ProductImportMapper,
    private readonly repository: ProductImportSessionRepository,
    @InjectQueue('product-import')
    private readonly productImportQueue: Queue<ProductImportJobData>,
  ) {}

  async execute(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Excel file is required');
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
    await this.productImportQueue.add('parse', { type: 'parse', sessionId });
    return session;
  }
}

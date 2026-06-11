import { BadRequestException, Injectable } from '@nestjs/common';
import { CategoryImportMapper } from '../category-import.mapper';
import { CategoryImportSessionRepository } from '../session/category-import-session.repository';
import { CategoryImportSession } from '../types';
import { ProcessCategoryImportSessionUseCase } from './process-category-import-session.use-case';

@Injectable()
export class CreateCategoryImportSessionUseCase {
  constructor(
    private readonly mapper: CategoryImportMapper,
    private readonly repository: CategoryImportSessionRepository,
    private readonly processSession: ProcessCategoryImportSessionUseCase,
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
    const session: CategoryImportSession = {
      id: sessionId,
      file_name: file.originalname,
      raw_file_name: rawFileName,
      created_at: now,
      updated_at: now,
      status: 'processing',
      progress: 10,
      headers: [],
      mapping: {},
      rows: [],
      items: [],
      summary: this.mapper.summarize({ rows: [], items: [] }),
    };

    await this.repository.saveSession(session);
    return this.processSession.execute(session);
  }
}

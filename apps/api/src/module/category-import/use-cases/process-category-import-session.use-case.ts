import { BadRequestException, Injectable } from '@nestjs/common';
import { ExcelImportParser } from 'app/common/importing/excel-import.parser';
import { CategoryImportMapper } from '../category-import.mapper';
import { CategoryImportValidator } from '../category-import.validator';
import { CategoryImportSessionRepository } from '../session/category-import-session.repository';
import { CategoryImportSession } from '../types';

@Injectable()
export class ProcessCategoryImportSessionUseCase {
  constructor(
    private readonly parser: ExcelImportParser,
    private readonly mapper: CategoryImportMapper,
    private readonly validator: CategoryImportValidator,
    private readonly repository: CategoryImportSessionRepository,
  ) {}

  async execute(session: CategoryImportSession) {
    try {
      const rawFile = await this.repository.readRawFile(
        session.id,
        session.raw_file_name,
      );
      const parsed = await this.parser.parse(rawFile);
      if (!parsed.headers.length) {
        throw new BadRequestException(
          'The uploaded file does not contain headers',
        );
      }

      const mapping = this.mapper.inferMapping(parsed.headers);
      const mappedItems = this.mapper.mapRows(parsed.rows, mapping);
      const items = await this.validator.validate(mappedItems);
      const readySession: CategoryImportSession = {
        ...session,
        status: 'ready',
        progress: 100,
        headers: parsed.headers,
        mapping,
        rows: parsed.rows,
        items,
        summary: this.mapper.summarize({ rows: parsed.rows, items }),
        updated_at: new Date().toISOString(),
      };
      await this.repository.saveSession(readySession);
      return readySession;
    } catch (error) {
      const failedSession: CategoryImportSession = {
        ...session,
        status: 'failed',
        progress: 100,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to parse category import file',
        updated_at: new Date().toISOString(),
      };
      await this.repository.saveSession(failedSession);
      throw error;
    }
  }
}

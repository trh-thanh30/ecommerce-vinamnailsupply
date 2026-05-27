import { BadRequestException, Injectable } from '@nestjs/common';
import { ProductImportExcelParser } from '../parsers/product-import-excel.parser';
import { ProductImportSessionRepository } from '../repository/product-import-session.repository';
import { ProductImportValidator } from '../validators/product-import.validator';
import { AssignProductImportSkusUseCase } from './assign-product-import-skus.use-case';
import { ProductImportMapper } from './product-import-mapper';

@Injectable()
export class ProcessProductImportSessionUseCase {
  constructor(
    private readonly parser: ProductImportExcelParser,
    private readonly mapper: ProductImportMapper,
    private readonly assignSkus: AssignProductImportSkusUseCase,
    private readonly validator: ProductImportValidator,
    private readonly repository: ProductImportSessionRepository,
  ) {}

  async execute(sessionId: string) {
    const session = await this.repository.getSession(sessionId);
    await this.repository.saveSession({
      ...session,
      status: 'processing',
      progress: 10,
      error: undefined,
      updated_at: new Date().toISOString(),
    });

    try {
      const rawFile = await this.repository.readRawFile(
        session.id,
        session.raw_file_name,
      );
      await this.repository.saveSession({
        ...session,
        status: 'processing',
        progress: 25,
        error: undefined,
        updated_at: new Date().toISOString(),
      });

      const parsed = await this.parser.parse(rawFile);
      if (!parsed.headers.length) {
        throw new BadRequestException(
          'The uploaded file does not contain headers',
        );
      }

      await this.repository.saveSession({
        ...session,
        status: 'processing',
        progress: 45,
        headers: parsed.headers,
        rows: parsed.rows,
        updated_at: new Date().toISOString(),
      });

      const mapping = this.mapper.inferMapping(parsed.headers);
      const mappedItems = this.mapper.mapRows(parsed.rows, mapping);
      await this.repository.saveSession({
        ...session,
        status: 'processing',
        progress: 65,
        headers: parsed.headers,
        mapping,
        rows: parsed.rows,
        updated_at: new Date().toISOString(),
      });

      const itemsWithSkus = await this.assignSkus.execute(mappedItems);
      await this.repository.saveSession({
        ...session,
        status: 'processing',
        progress: 80,
        headers: parsed.headers,
        mapping,
        rows: parsed.rows,
        items: itemsWithSkus,
        updated_at: new Date().toISOString(),
      });

      const items = await this.validator.validate(itemsWithSkus);
      await this.repository.saveSession({
        ...session,
        status: 'processing',
        progress: 95,
        headers: parsed.headers,
        mapping,
        rows: parsed.rows,
        items,
        summary: this.mapper.summarize({ rows: parsed.rows, items }),
        updated_at: new Date().toISOString(),
      });

      const readySession = {
        ...session,
        status: 'ready' as const,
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
      const failedSession = {
        ...session,
        status: 'failed' as const,
        progress: 100,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to parse import file',
        updated_at: new Date().toISOString(),
      };
      await this.repository.saveSession(failedSession);
      throw error;
    }
  }
}

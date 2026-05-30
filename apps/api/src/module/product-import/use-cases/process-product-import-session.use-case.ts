import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { BadRequestError } from 'app/common/response';
import { ProductImportExcelParser } from '../parsers/product-import-excel.parser';
import {
  productImportConfig,
  productImportMaxRowsMessage,
} from '../product-import.config';
import { ProductImportSessionRepository } from '../repository/product-import-session.repository';
import {
  ProductImportColumnMapping,
  ProductImportDraftItem,
  ProductImportRawRow,
  ProductImportSession,
} from '../types/product-import.types';
import { ProductImportValidator } from '../validators/product-import.validator';
import { AssignProductImportSkusUseCase } from './assign-product-import-skus.use-case';
import { ProductImportCancelledError } from './product-import-cancelled.error';
import { ProductImportMapper } from './product-import-mapper';

@Injectable()
export class ProcessProductImportSessionUseCase {
  private static readonly PREVIEW_BATCH_SIZE = 50;

  constructor(
    private readonly parser: ProductImportExcelParser,
    private readonly mapper: ProductImportMapper,
    private readonly assignSkus: AssignProductImportSkusUseCase,
    private readonly validator: ProductImportValidator,
    private readonly repository: ProductImportSessionRepository,
    @Inject(productImportConfig.KEY)
    private readonly config: ConfigType<typeof productImportConfig>,
  ) {}

  async execute(sessionId: string) {
    const session = await this.repository.getSession(sessionId);
    this.throwIfCancelled(session.status);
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
      await this.assertNotCancelled(session.id);
      await this.repository.saveSession({
        ...session,
        status: 'processing',
        progress: 20,
        error: undefined,
        updated_at: new Date().toISOString(),
      });

      const parsed = await this.parser.parse(rawFile);
      await this.assertNotCancelled(session.id);
      if (!parsed.headers.length) {
        throw new BadRequestError('The uploaded file does not contain headers');
      }
      if (parsed.rows.length > this.config.maxRows) {
        throw new BadRequestError(productImportMaxRowsMessage(this.config));
      }

      const mapping = this.mapper.inferMapping(parsed.headers);
      await this.assertNotCancelled(session.id);
      await this.repository.saveSession({
        ...session,
        status: 'processing',
        progress: 30,
        headers: parsed.headers,
        mapping,
        rows: parsed.rows,
        updated_at: new Date().toISOString(),
      });

      const mappedItems = await this.savePreviewBatches(
        session,
        parsed.headers,
        mapping,
        parsed.rows,
      );

      const itemsWithSkus = await this.assignSkus.execute(mappedItems);
      await this.assertNotCancelled(session.id);
      await this.repository.saveSession({
        ...session,
        status: 'processing',
        progress: 82,
        headers: parsed.headers,
        mapping,
        rows: parsed.rows,
        items: itemsWithSkus,
        summary: this.mapper.summarize({
          rows: parsed.rows,
          items: itemsWithSkus,
        }),
        updated_at: new Date().toISOString(),
      });

      const items = await this.validator.validate(itemsWithSkus);
      await this.assertNotCancelled(session.id);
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
      if (error instanceof ProductImportCancelledError) {
        const cancelledSession = await this.repository.getSession(session.id);
        return cancelledSession;
      }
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

  private async savePreviewBatches(
    session: ProductImportSession,
    headers: string[],
    mapping: ProductImportColumnMapping,
    rows: ProductImportRawRow[],
  ) {
    const totalRows = rows.length;
    if (totalRows === 0) {
      await this.assertNotCancelled(session.id);
      await this.repository.saveSession({
        ...session,
        status: 'processing',
        progress: 70,
        headers,
        mapping,
        rows,
        items: [],
        summary: this.mapper.summarize({ rows, items: [] }),
        updated_at: new Date().toISOString(),
      });
      return [];
    }

    let mappedItems: ProductImportDraftItem[] = [];
    for (
      let rowCount = ProcessProductImportSessionUseCase.PREVIEW_BATCH_SIZE;
      rowCount < totalRows;
      rowCount += ProcessProductImportSessionUseCase.PREVIEW_BATCH_SIZE
    ) {
      await this.assertNotCancelled(session.id);
      const previewRows = rows.slice(0, rowCount);
      mappedItems = this.mapper.mapRows(previewRows, mapping);
      await this.repository.saveSession({
        ...session,
        status: 'processing',
        progress: this.previewProgress(rowCount, totalRows),
        headers,
        mapping,
        rows,
        items: mappedItems,
        summary: this.mapper.summarize({ rows, items: mappedItems }),
        updated_at: new Date().toISOString(),
      });
    }

    mappedItems = this.mapper.mapRows(rows, mapping);
    await this.assertNotCancelled(session.id);
    await this.repository.saveSession({
      ...session,
      status: 'processing',
      progress: 70,
      headers,
      mapping,
      rows,
      items: mappedItems,
      summary: this.mapper.summarize({ rows, items: mappedItems }),
      updated_at: new Date().toISOString(),
    });

    return mappedItems;
  }

  private previewProgress(doneRows: number, totalRows: number) {
    if (totalRows <= 0) return 70;
    return Math.min(
      70,
      Math.max(35, Math.round(35 + (doneRows / totalRows) * 35)),
    );
  }

  private async assertNotCancelled(sessionId: string) {
    const session = await this.repository.getSession(sessionId);
    this.throwIfCancelled(session.status);
  }

  private throwIfCancelled(status: ProductImportSession['status']) {
    if (status === 'cancelled') {
      throw new ProductImportCancelledError();
    }
  }
}

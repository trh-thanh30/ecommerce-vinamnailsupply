import { Injectable } from '@nestjs/common';
import { CategoryImportMapper } from '../category-import.mapper';
import { CategoryImportValidator } from '../category-import.validator';
import { UpdateCategoryImportMappingDto } from '../dto/category-import.dto';
import { CategoryImportSessionRepository } from '../session/category-import-session.repository';
import { CategoryImportSession } from '../types';

@Injectable()
export class UpdateCategoryImportMappingUseCase {
  constructor(
    private readonly mapper: CategoryImportMapper,
    private readonly validator: CategoryImportValidator,
    private readonly repository: CategoryImportSessionRepository,
  ) {}

  async execute(sessionId: string, dto: UpdateCategoryImportMappingDto) {
    const session = await this.repository.getSession(sessionId);
    return this.rebuildPreview(session, dto.mapping);
  }

  private async rebuildPreview(
    session: CategoryImportSession,
    mapping: CategoryImportSession['mapping'],
  ) {
    const mappedItems = this.mapper.mapRows(session.rows, mapping);
    const items = await this.validator.validate(mappedItems);
    const next: CategoryImportSession = {
      ...session,
      status: 'ready',
      progress: 100,
      mapping,
      items,
      summary: this.mapper.summarize({ rows: session.rows, items }),
      updated_at: new Date().toISOString(),
    };
    await this.repository.saveSession(next);
    return next;
  }
}

import { Injectable } from '@nestjs/common';
import { CategoryImportMapper } from '../category-import.mapper';
import { UpdateCategoryImportSelectionDto } from '../dto/category-import.dto';
import { CategoryImportSessionRepository } from '../session/category-import-session.repository';

@Injectable()
export class UpdateCategoryImportSelectionUseCase {
  constructor(
    private readonly mapper: CategoryImportMapper,
    private readonly repository: CategoryImportSessionRepository,
  ) {}

  async execute(sessionId: string, dto: UpdateCategoryImportSelectionDto) {
    const session = await this.repository.getSession(sessionId);
    const selected = new Set(dto.selected_item_keys);
    const items = session.items.map((item) => ({
      ...item,
      selected: item.status !== 'error' && selected.has(item.key),
    }));
    const next = {
      ...session,
      items,
      summary: this.mapper.summarize({ rows: session.rows, items }),
      updated_at: new Date().toISOString(),
    };
    await this.repository.saveSession(next);
    return next;
  }
}

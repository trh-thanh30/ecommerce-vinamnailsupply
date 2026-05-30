import { BadRequestException, Injectable } from '@nestjs/common';
import { UpdateProductImportSelectionDto } from '../dto/product-import.dto';
import { ProductImportSessionRepository } from '../repository/product-import-session.repository';
import { ProductImportMapper } from './product-import-mapper';

@Injectable()
export class UpdateProductImportSelectionUseCase {
  constructor(
    private readonly mapper: ProductImportMapper,
    private readonly repository: ProductImportSessionRepository,
  ) {}

  async execute(sessionId: string, dto: UpdateProductImportSelectionDto) {
    const session = await this.repository.getSession(sessionId);
    if (session.status !== 'ready') {
      throw new BadRequestException(
        'Import session is not ready for item selection updates',
      );
    }

    const targetKeys = dto.item_keys?.length
      ? new Set(dto.item_keys)
      : undefined;
    const items = session.items.map((item) => {
      if (item.status === 'error') return item;
      if (targetKeys && !targetKeys.has(item.key)) return item;
      return {
        ...item,
        selected: dto.selected,
      };
    });
    const updated = {
      ...session,
      items,
      summary: this.mapper.summarize({ rows: session.rows, items }),
      updated_at: new Date().toISOString(),
    };

    await this.repository.saveSession(updated);
    return updated;
  }
}

import { BadRequestException, Injectable } from '@nestjs/common';
import { UpdateProductImportItemDto } from '../dto/product-import.dto';
import { ProductImportSessionRepository } from '../repository/product-import-session.repository';
import { AssignProductImportSkusUseCase } from './assign-product-import-skus.use-case';
import { ProductImportMapper } from './product-import-mapper';
import { ProductImportValidator } from '../validators/product-import.validator';

@Injectable()
export class UpdateProductImportItemUseCase {
  constructor(
    private readonly mapper: ProductImportMapper,
    private readonly assignSkus: AssignProductImportSkusUseCase,
    private readonly validator: ProductImportValidator,
    private readonly repository: ProductImportSessionRepository,
  ) {}

  async execute(
    sessionId: string,
    itemKey: string,
    dto: UpdateProductImportItemDto,
  ) {
    const session = await this.repository.getSession(sessionId);
    if (session.status !== 'ready') {
      throw new BadRequestException(
        'Import session is not ready for item updates',
      );
    }

    const mergedItems = session.items.map((item) =>
      item.key === itemKey
        ? {
            ...item,
            selected: dto.selected ?? item.selected,
            product: dto.product
              ? {
                  ...item.product,
                  ...dto.product,
                }
              : item.product,
            variants: dto.variants ?? item.variants,
          }
        : item,
    );
    const items = await this.validator.validate(
      await this.assignSkus.execute(mergedItems),
    );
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

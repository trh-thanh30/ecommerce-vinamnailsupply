import { BadRequestException, Injectable } from '@nestjs/common';
import { UpdateProductImportMappingDto } from '../dto/product-import.dto';
import { ProductImportSessionRepository } from '../repository/product-import-session.repository';
import { ProductImportColumnMapping } from '../types/product-import.types';
import { ProductImportValidator } from '../validators/product-import.validator';
import { AssignProductImportSkusUseCase } from './assign-product-import-skus.use-case';
import { ProductImportMapper } from './product-import-mapper';

@Injectable()
export class UpdateProductImportMappingUseCase {
  constructor(
    private readonly mapper: ProductImportMapper,
    private readonly assignSkus: AssignProductImportSkusUseCase,
    private readonly validator: ProductImportValidator,
    private readonly repository: ProductImportSessionRepository,
  ) {}

  async execute(sessionId: string, dto: UpdateProductImportMappingDto) {
    const session = await this.repository.getSession(sessionId);
    if (session.status !== 'ready') {
      throw new BadRequestException('Import session is not ready for mapping');
    }

    const mapping = this.cleanMapping(dto.mapping, session.headers);
    const mappedItems = this.mapper.mapRows(session.rows, mapping);
    const items = await this.validator.validate(
      await this.assignSkus.execute(mappedItems),
    );
    const updated = {
      ...session,
      mapping,
      items,
      summary: this.mapper.summarize({ rows: session.rows, items }),
      updated_at: new Date().toISOString(),
    };

    await this.repository.saveSession(updated);
    return updated;
  }

  private cleanMapping(
    mapping: ProductImportColumnMapping,
    headers: string[],
  ): ProductImportColumnMapping {
    return Object.fromEntries(
      Object.entries(mapping).filter(
        ([, value]) => value && headers.includes(value),
      ),
    ) as ProductImportColumnMapping;
  }
}

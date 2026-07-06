import { BadRequestException, Injectable } from '@nestjs/common';
import { ProductImportCatalogRepository } from '../committing/product-import-catalog.repository';
import { UpdateProductImportCategoryMappingDto } from '../dto/product-import.dto';
import { ProductImportSessionRepository } from '../session/product-import-session.repository';
import { ProductImportValidator } from '../validators/product-import.validator';
import { ProductImportMapper } from './product-import-mapper';

@Injectable()
export class UpdateProductImportCategoryMappingUseCase {
  constructor(
    private readonly mapper: ProductImportMapper,
    private readonly validator: ProductImportValidator,
    private readonly sessionRepository: ProductImportSessionRepository,
    private readonly catalogRepository: ProductImportCatalogRepository,
  ) {}

  async execute(sessionId: string, dto: UpdateProductImportCategoryMappingDto) {
    const session = await this.sessionRepository.getSession(sessionId);
    if (session.status !== 'ready') {
      throw new BadRequestException(
        'Import session is not ready for category mapping updates',
      );
    }

    const category = await this.catalogRepository.findCategoryById(
      dto.category_id,
    );
    if (!category) {
      throw new BadRequestException('The selected category no longer exists');
    }

    const sourcePath = this.normalizePath(dto.source_path);
    const matchingKeys = new Set(
      session.items
        .filter(
          (item) =>
            this.normalizePath(item.product.category_path) === sourcePath &&
            item.errors.some(
              (issue) => issue.code === 'category_path_mismatch',
            ),
        )
        .map((item) => item.key),
    );
    if (!matchingKeys.size) {
      throw new BadRequestException(
        'No import products match the supplied category path',
      );
    }

    const mergedItems = session.items.map((item) =>
      matchingKeys.has(item.key)
        ? {
            ...item,
            manually_edited: true,
            product: {
              ...item.product,
              category_id: category.id,
            },
          }
        : item,
    );
    const validatedItems = await this.validator.validate(mergedItems);
    const previousItems = new Map(
      session.items.map((item) => [item.key, item]),
    );
    const items = validatedItems.map((item) => {
      if (!matchingKeys.has(item.key)) return item;
      const previousItem = previousItems.get(item.key);
      return {
        ...item,
        resolved_error:
          item.status !== 'error' &&
          Boolean(
            previousItem?.status === 'error' || previousItem?.resolved_error,
          ),
      };
    });
    const updated = {
      ...session,
      items,
      summary: this.mapper.summarize({ rows: session.rows, items }),
      updated_at: new Date().toISOString(),
    };

    await this.sessionRepository.saveSession(updated);
    return updated;
  }

  private normalizePath(path?: string) {
    return (
      path
        ?.split(/>|\/|,|\|/)
        .map((part) => part.trim().toLowerCase())
        .filter(Boolean)
        .join(' | ') ?? ''
    );
  }
}

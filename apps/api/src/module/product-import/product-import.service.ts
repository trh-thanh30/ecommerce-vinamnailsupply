import { Injectable } from '@nestjs/common';
import {
  CommitProductImportDto,
  UpdateProductImportCategoryMappingDto,
  UpdateProductImportItemDto,
  UpdateProductImportMappingDto,
  UpdateProductImportSelectionDto,
} from './dto/product-import.dto';
import { CommitProductImportUseCase } from './use-cases/commit-product-import.use-case';
import { CreateProductImportSessionUseCase } from './use-cases/create-product-import-session.use-case';
import { DeleteProductImportSessionUseCase } from './use-cases/delete-product-import-session.use-case';
import { GetProductImportSessionUseCase } from './use-cases/get-product-import-session.use-case';
import { ProcessProductImportSessionUseCase } from './use-cases/process-product-import-session.use-case';
import { QueueProductImportCommitUseCase } from './use-cases/queue-product-import-commit.use-case';
import { UpdateProductImportItemUseCase } from './use-cases/update-product-import-item.use-case';
import { UpdateProductImportMappingUseCase } from './use-cases/update-product-import-mapping.use-case';
import { UpdateProductImportSelectionUseCase } from './use-cases/update-product-import-selection.use-case';
import { UpdateProductImportCategoryMappingUseCase } from './use-cases/update-product-import-category-mapping.use-case';
import { ProductImportSessionRepository } from './session/product-import-session.repository';
import { CancelProductImportSessionUseCase } from './use-cases/cancel-product-import-session.use-case';

@Injectable()
export class ProductImportService {
  constructor(
    private readonly createSessionUseCase: CreateProductImportSessionUseCase,
    private readonly processSessionUseCase: ProcessProductImportSessionUseCase,
    private readonly getSessionUseCase: GetProductImportSessionUseCase,
    private readonly updateMappingUseCase: UpdateProductImportMappingUseCase,
    private readonly updateItemUseCase: UpdateProductImportItemUseCase,
    private readonly updateSelectionUseCase: UpdateProductImportSelectionUseCase,
    private readonly updateCategoryMappingUseCase: UpdateProductImportCategoryMappingUseCase,
    private readonly queueCommitUseCase: QueueProductImportCommitUseCase,
    private readonly commitUseCase: CommitProductImportUseCase,
    private readonly cancelUseCase: CancelProductImportSessionUseCase,
    private readonly deleteSessionUseCase: DeleteProductImportSessionUseCase,
    private readonly repository: ProductImportSessionRepository,
  ) {}

  createSession(file: Express.Multer.File) {
    return this.createSessionUseCase.execute(file);
  }

  processSession(sessionId: string) {
    return this.processSessionUseCase.execute(sessionId);
  }

  getSession(sessionId: string) {
    return this.getSessionUseCase.execute(sessionId);
  }

  updateMapping(sessionId: string, dto: UpdateProductImportMappingDto) {
    return this.updateMappingUseCase.execute(sessionId, dto);
  }

  updateItem(
    sessionId: string,
    itemKey: string,
    dto: UpdateProductImportItemDto,
  ) {
    return this.updateItemUseCase.execute(sessionId, itemKey, dto);
  }

  updateSelection(sessionId: string, dto: UpdateProductImportSelectionDto) {
    return this.updateSelectionUseCase.execute(sessionId, dto);
  }

  updateCategoryMapping(
    sessionId: string,
    dto: UpdateProductImportCategoryMappingDto,
  ) {
    return this.updateCategoryMappingUseCase.execute(sessionId, dto);
  }

  commit(sessionId: string, dto: CommitProductImportDto) {
    return this.queueCommitUseCase.execute(sessionId, dto);
  }

  commitSession(sessionId: string, dto: CommitProductImportDto) {
    return this.commitUseCase.execute(sessionId, dto);
  }

  cancel(sessionId: string) {
    return this.cancelUseCase.execute(sessionId);
  }

  async failSession(sessionId: string, message: string) {
    const session = await this.repository.getSession(sessionId);
    if (session.status === 'cancelled') return session;
    return this.repository.saveSession({
      ...session,
      status: 'failed',
      progress: 100,
      error: message,
      updated_at: new Date().toISOString(),
    });
  }

  deleteSession(sessionId: string) {
    return this.deleteSessionUseCase.execute(sessionId);
  }
}

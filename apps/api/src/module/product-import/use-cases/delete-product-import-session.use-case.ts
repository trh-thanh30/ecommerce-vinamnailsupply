import { Injectable } from '@nestjs/common';
import { ProductImportSessionRepository } from '../session/product-import-session.repository';

@Injectable()
export class DeleteProductImportSessionUseCase {
  constructor(private readonly repository: ProductImportSessionRepository) {}

  execute(sessionId: string) {
    return this.repository.deleteSession(sessionId);
  }
}

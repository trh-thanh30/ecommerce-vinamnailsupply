import { Injectable } from '@nestjs/common';
import { ProductImportSessionRepository } from '../repository/product-import-session.repository';

@Injectable()
export class GetProductImportSessionUseCase {
  constructor(private readonly repository: ProductImportSessionRepository) {}

  execute(sessionId: string) {
    return this.repository.getSession(sessionId);
  }
}

import { Injectable } from '@nestjs/common';
import { CategoryImportSessionRepository } from '../session/category-import-session.repository';

@Injectable()
export class DeleteCategoryImportSessionUseCase {
  constructor(private readonly repository: CategoryImportSessionRepository) {}

  execute(sessionId: string) {
    return this.repository.deleteSession(sessionId);
  }
}

import { Injectable } from '@nestjs/common';
import {
  CommitCategoryImportDto,
  UpdateCategoryImportMappingDto,
  UpdateCategoryImportSelectionDto,
} from './dto/category-import.dto';
import { CommitCategoryImportUseCase } from './use-cases/commit-category-import.use-case';
import { CreateCategoryImportSessionUseCase } from './use-cases/create-category-import-session.use-case';
import { DeleteCategoryImportSessionUseCase } from './use-cases/delete-category-import-session.use-case';
import { GetCategoryImportSessionUseCase } from './use-cases/get-category-import-session.use-case';
import { UpdateCategoryImportMappingUseCase } from './use-cases/update-category-import-mapping.use-case';
import { UpdateCategoryImportSelectionUseCase } from './use-cases/update-category-import-selection.use-case';

@Injectable()
export class CategoryImportService {
  constructor(
    private readonly createSessionUseCase: CreateCategoryImportSessionUseCase,
    private readonly getSessionUseCase: GetCategoryImportSessionUseCase,
    private readonly updateMappingUseCase: UpdateCategoryImportMappingUseCase,
    private readonly updateSelectionUseCase: UpdateCategoryImportSelectionUseCase,
    private readonly commitUseCase: CommitCategoryImportUseCase,
    private readonly deleteSessionUseCase: DeleteCategoryImportSessionUseCase,
  ) {}

  createSession(file: Express.Multer.File) {
    return this.createSessionUseCase.execute(file);
  }

  getSession(sessionId: string) {
    return this.getSessionUseCase.execute(sessionId);
  }

  updateMapping(sessionId: string, dto: UpdateCategoryImportMappingDto) {
    return this.updateMappingUseCase.execute(sessionId, dto);
  }

  updateSelection(sessionId: string, dto: UpdateCategoryImportSelectionDto) {
    return this.updateSelectionUseCase.execute(sessionId, dto);
  }

  commit(sessionId: string, dto: CommitCategoryImportDto) {
    return this.commitUseCase.execute(sessionId, dto);
  }

  deleteSession(sessionId: string) {
    return this.deleteSessionUseCase.execute(sessionId);
  }
}

import { Injectable } from '@nestjs/common';
import { Category, Prisma } from '@prisma/client';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { CategoryRepository } from './repositories/category.repository';
import { CategoryTreeNode } from './use-cases/category-tree.util';
import { CreateCategoryUseCase } from './use-cases/create-category.use-case';
import { ExportCategoriesUseCase } from './use-cases/export-categories.use-case';
import { GetCategoryStatsUseCase } from './use-cases/get-category-stats.use-case';
import { GetCategoryTreeUseCase } from './use-cases/get-category-tree.use-case';
import { GetCategoryUseCase } from './use-cases/get-category.use-case';
import { HardDeleteCategoryUseCase } from './use-cases/hard-delete-category.use-case';
import { ListCategoriesUseCase } from './use-cases/list-categories.use-case';
import { RemoveCategoryUseCase } from './use-cases/remove-category.use-case';
import { ReorderCategoriesUseCase } from './use-cases/reorder-categories.use-case';
import { UpdateCategoryUseCase } from './use-cases/update-category.use-case';

@Injectable()
export class CategoryService {
  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly createCategoryUseCase: CreateCategoryUseCase,
    private readonly listCategoriesUseCase: ListCategoriesUseCase,
    private readonly getCategoryUseCase: GetCategoryUseCase,
    private readonly getCategoryTreeUseCase: GetCategoryTreeUseCase,
    private readonly getCategoryStatsUseCase: GetCategoryStatsUseCase,
    private readonly hardDeleteCategoryUseCase: HardDeleteCategoryUseCase,
    private readonly updateCategoryUseCase: UpdateCategoryUseCase,
    private readonly removeCategoryUseCase: RemoveCategoryUseCase,
    private readonly reorderCategoriesUseCase: ReorderCategoriesUseCase,
    private readonly exportCategoriesUseCase: ExportCategoriesUseCase,
  ) {}

  create(dto: CreateCategoryDto): Promise<Category> {
    return this.createCategoryUseCase.execute(dto);
  }

  findAll(query: Prisma.CategoryFindManyArgs) {
    return this.listCategoriesUseCase.execute(query);
  }

  getStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
  }> {
    return this.getCategoryStatsUseCase.execute();
  }

  getTree(): Promise<CategoryTreeNode[]> {
    return this.getCategoryTreeUseCase.execute();
  }

  findOne(id: string): Promise<Category & { child_ids: string[] }> {
    return this.getCategoryUseCase.findById(id);
  }

  findBySlug(slug: string): Promise<Category> {
    return this.getCategoryUseCase.findBySlug(slug);
  }

  update(id: string, dto: UpdateCategoryDto): Promise<Category> {
    return this.updateCategoryUseCase.execute(id, dto);
  }

  remove(id: string): Promise<void> {
    return this.removeCategoryUseCase.execute(id);
  }

  hardRemove(id: string): Promise<void> {
    return this.hardDeleteCategoryUseCase.execute(id);
  }

  reorder(orders: { id: string; sort_order: number }[]): Promise<void> {
    return this.reorderCategoriesUseCase.execute(orders);
  }

  async checkNameExists(name: string, excludeId?: string): Promise<boolean> {
    const existing = await this.categoryRepository.findExistingByName(
      name,
      excludeId,
    );
    return !!existing;
  }

  exportExcel(filters?: {
    is_active?: boolean;
    parent_id?: string;
    q?: string;
  }): Promise<{ buffer: Buffer; fileName: string }> {
    return this.exportCategoriesUseCase.execute(filters);
  }
}

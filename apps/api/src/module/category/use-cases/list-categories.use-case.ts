import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CategoryRepository } from '../repositories/category.repository';

@Injectable()
export class ListCategoriesUseCase {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async execute(query: Prisma.CategoryFindManyArgs) {
    const [data, total] = await this.categoryRepository.list(query);

    return {
      data,
      pagination: {
        total,
        page:
          query.skip !== undefined && query.take !== undefined
            ? Math.floor(query.skip / query.take) + 1
            : 1,
        limit: query.take ?? 10,
        totalPages: query.take ? Math.ceil(total / query.take) : 1,
      },
    };
  }
}

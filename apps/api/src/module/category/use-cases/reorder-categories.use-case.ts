import { Injectable } from '@nestjs/common';
import { CategoryRepository } from '../repositories/category.repository';

@Injectable()
export class ReorderCategoriesUseCase {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async execute(orders: { id: string; sort_order: number }[]): Promise<void> {
    await Promise.all(
      orders.map((item) =>
        this.categoryRepository.update(item.id, {
          sort_order: item.sort_order,
        }),
      ),
    );
  }
}

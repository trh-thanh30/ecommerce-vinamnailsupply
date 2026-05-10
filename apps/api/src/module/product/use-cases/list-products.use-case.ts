import { Injectable } from '@nestjs/common';
import { Prisma, User, product_status } from '@prisma/client';
import { ProductRepository } from '../repository/product.repository';
import {
  canAccessInactiveProducts,
  serializeProduct,
} from './product-business-rules';

@Injectable()
export class ListProductsUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute(
    query: {
      where: Record<string, unknown>;
      skip: number;
      take: number;
      orderBy: Record<string, 'asc' | 'desc'>;
    },
    currentUser?: Pick<User, 'customer_tier' | 'role'> | null,
  ) {
    const { where, skip, take, orderBy } = query;
    const canFilterStatus = canAccessInactiveProducts(currentUser);

    // If filtering by category_id, expand to include all descendant categories
    let expandedWhere = { ...where };
    if (typeof where.category_id === 'string') {
      const allCategoryIds =
        await this.productRepository.findAllDescendantCategoryIds(
          where.category_id,
        );
      expandedWhere = {
        ...where,
        category_id: { in: allCategoryIds },
      };
    }

    const finalWhere: Prisma.ProductWhereInput = {
      ...expandedWhere,
      is_deleted: false,
      status:
        canFilterStatus && where.status
          ? (where.status as product_status)
          : product_status.ACTIVE,
    };

    const [data, total] = await this.productRepository.list({
      where: finalWhere,
      skip,
      take,
      orderBy,
    });

    return {
      data: data.map((product) =>
        serializeProduct(product, currentUser?.customer_tier),
      ),
      pagination: {
        total,
        page: Math.floor(skip / take) + 1,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    };
  }
}

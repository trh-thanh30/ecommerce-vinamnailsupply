import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ProductVariantRepository } from '../repositories/product-variant.repository';

@Injectable()
export class ListProductVariantsUseCase {
  constructor(
    private readonly productVariantRepository: ProductVariantRepository,
  ) {}

  async execute(
    productId: string,
    prismaQuery: {
      where: Prisma.ProductVariantWhereInput;
      skip: number;
      take: number;
      orderBy: Prisma.ProductVariantOrderByWithRelationInput[];
    },
  ) {
    const [items, total] = await this.productVariantRepository.listByProduct(
      productId,
      prismaQuery,
    );

    return { items, total };
  }
}

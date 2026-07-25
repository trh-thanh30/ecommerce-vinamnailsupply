import { Injectable } from '@nestjs/common';
import { Prisma, ProductVariant } from '@prisma/client';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto';
import { CreateProductVariantUseCase } from './use-cases/create-product-variant.use-case';
import { GetProductVariantUseCase } from './use-cases/get-product-variant.use-case';
import { HardDeleteProductVariantUseCase } from './use-cases/hard-delete-product-variant.use-case';
import { ListProductVariantsUseCase } from './use-cases/list-product-variants.use-case';
import { RemoveProductVariantUseCase } from './use-cases/remove-product-variant.use-case';
import { UpdateProductVariantUseCase } from './use-cases/update-product-variant.use-case';

@Injectable()
export class ProductVariantService {
  constructor(
    private readonly createProductVariantUseCase: CreateProductVariantUseCase,
    private readonly listProductVariantsUseCase: ListProductVariantsUseCase,
    private readonly getProductVariantUseCase: GetProductVariantUseCase,
    private readonly hardDeleteProductVariantUseCase: HardDeleteProductVariantUseCase,
    private readonly updateProductVariantUseCase: UpdateProductVariantUseCase,
    private readonly removeProductVariantUseCase: RemoveProductVariantUseCase,
  ) {}

  create(
    dto: CreateProductVariantDto,
    tx?: Prisma.TransactionClient,
  ): Promise<ProductVariant> {
    return this.createProductVariantUseCase.execute(dto, tx);
  }

  findAllByProduct(
    productId: string,
    prismaQuery: {
      where: Prisma.ProductVariantWhereInput;
      skip: number;
      take: number;
      orderBy: Prisma.ProductVariantOrderByWithRelationInput[];
    },
  ) {
    return this.listProductVariantsUseCase.execute(productId, prismaQuery);
  }

  findOne(id: string): Promise<ProductVariant> {
    return this.getProductVariantUseCase.execute(id);
  }

  update(id: string, dto: UpdateProductVariantDto): Promise<ProductVariant> {
    return this.updateProductVariantUseCase.execute(id, dto);
  }

  remove(id: string): Promise<void> {
    return this.removeProductVariantUseCase.execute(id);
  }

  hardRemove(id: string): Promise<void> {
    return this.hardDeleteProductVariantUseCase.execute(id);
  }
}

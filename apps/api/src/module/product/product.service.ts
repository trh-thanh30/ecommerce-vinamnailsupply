import { Injectable } from '@nestjs/common';
import { Product, ProductVariant, User } from '@prisma/client';
import { ProductRepository } from './repository/product.repository';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateProductUseCase } from './use-cases/create-product.use-case';
import { GetGlobalProductStatsUseCase } from './use-cases/get-global-product-stats.use-case';
import { GetPopularProductsUseCase } from './use-cases/get-popular-products.use-case';
import { GetProductStatsUseCase } from './use-cases/get-product-stats.use-case';
import { GetProductUseCase } from './use-cases/get-product.use-case';
import { ListProductsUseCase } from './use-cases/list-products.use-case';
import { RemoveProductUseCase } from './use-cases/remove-product.use-case';
import { UpdateProductUseCase } from './use-cases/update-product.use-case';

@Injectable()
export class ProductService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly createProductUseCase: CreateProductUseCase,
    private readonly listProductsUseCase: ListProductsUseCase,
    private readonly getProductUseCase: GetProductUseCase,
    private readonly updateProductUseCase: UpdateProductUseCase,
    private readonly removeProductUseCase: RemoveProductUseCase,
    private readonly getProductStatsUseCase: GetProductStatsUseCase,
    private readonly getPopularProductsUseCase: GetPopularProductsUseCase,
    private readonly getGlobalProductStatsUseCase: GetGlobalProductStatsUseCase,
  ) {}

  create(
    dto: CreateProductDto,
    user: User,
    files?: { images?: Express.Multer.File[] },
  ): Promise<Product & { variants: ProductVariant[] }> {
    return this.createProductUseCase.execute(dto, user, files);
  }

  findAll(
    query: {
      where: Record<string, unknown>;
      skip: number;
      take: number;
      orderBy: Record<string, 'asc' | 'desc'>;
    },
    currentUser?: Pick<User, 'customer_tier' | 'role'> | null,
  ) {
    return this.listProductsUseCase.execute(query, currentUser);
  }

  findOne(
    id: string,
    currentUser?: Pick<User, 'customer_tier' | 'role'> | null,
  ): Promise<Product> {
    return this.getProductUseCase.findById(id, currentUser);
  }

  findBySlug(
    slug: string,
    currentUser?: Pick<User, 'customer_tier' | 'role'> | null,
  ): Promise<Product> {
    return this.getProductUseCase.findBySlug(slug, currentUser);
  }

  update(
    id: string,
    dto: UpdateProductDto,
    user: User,
    files?: { images?: Express.Multer.File[] },
  ): Promise<Product> {
    return this.updateProductUseCase.execute(id, dto, user, files);
  }

  remove(id: string): Promise<void> {
    return this.removeProductUseCase.execute(id);
  }

  getProductsPopular() {
    return this.getPopularProductsUseCase.execute();
  }

  async incrementViewCount(id: string): Promise<void> {
    await this.productRepository.incrementViewCount(id);
  }

  getProductStats(id: string): Promise<any> {
    return this.getProductStatsUseCase.execute(id);
  }

  async checkNameExists(name: string, excludeId?: string): Promise<boolean> {
    const existing = await this.productRepository.findExistingByName(
      name,
      excludeId,
    );
    return !!existing;
  }

  getGlobalStats() {
    return this.getGlobalProductStatsUseCase.execute();
  }
}

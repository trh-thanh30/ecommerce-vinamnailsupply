import { Injectable } from '@nestjs/common';
import { Product, product_status, ProductVariant } from '@prisma/client';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductRepository } from './repositories/product.repository';
import { CreateProductUseCase } from './use-cases/create-product.use-case';
import { ExportProductsUseCase } from './use-cases/export-products.use-case';
import { GetGlobalProductStatsUseCase } from './use-cases/get-global-product-stats.use-case';
import { GetPopularProductsUseCase } from './use-cases/get-popular-products.use-case';
import { GetProductStatsUseCase } from './use-cases/get-product-stats.use-case';
import { GetProductUseCase } from './use-cases/get-product.use-case';
import { HardDeleteProductUseCase } from './use-cases/hard-delete-product.use-case';
import { ListProductsUseCase } from './use-cases/list-products.use-case';
import { ResolveHomepageProductSectionUseCase } from './use-cases/resolve-homepage-product-section.use-case';
import { ListProductFeedUseCase } from './use-cases/list-product-feed.use-case';
import { ListRelatedProductsUseCase } from './use-cases/list-related-products.use-case';
import {
  ProductPricingUser,
  ProductRequestUser,
} from './use-cases/product-business-rules';
import { RemoveProductUseCase } from './use-cases/remove-product.use-case';
import { RecordProductViewUseCase } from './use-cases/record-product-view.use-case';
import { UpdateProductUseCase } from './use-cases/update-product.use-case';
import {
  ProductFeedSortDirection,
  ProductFeedSortField,
} from './use-cases/product-feed-cursor';

@Injectable()
export class ProductService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly createProductUseCase: CreateProductUseCase,
    private readonly listProductsUseCase: ListProductsUseCase,
    private readonly listProductFeedUseCase: ListProductFeedUseCase,
    private readonly listRelatedProductsUseCase: ListRelatedProductsUseCase,
    private readonly getProductUseCase: GetProductUseCase,
    private readonly hardDeleteProductUseCase: HardDeleteProductUseCase,
    private readonly updateProductUseCase: UpdateProductUseCase,
    private readonly removeProductUseCase: RemoveProductUseCase,
    private readonly getProductStatsUseCase: GetProductStatsUseCase,
    private readonly getPopularProductsUseCase: GetPopularProductsUseCase,
    private readonly getGlobalProductStatsUseCase: GetGlobalProductStatsUseCase,
    private readonly exportProductsUseCase: ExportProductsUseCase,
    private readonly recordProductViewUseCase: RecordProductViewUseCase,
    private readonly resolveHomepageProductSectionUseCase: ResolveHomepageProductSectionUseCase,
  ) {}

  findHomepageSectionProducts(
    section: import('@repo/shared/core').HomepageProductSectionResolutionInput,
    currentUser?: ProductPricingUser | null,
  ) {
    return this.resolveHomepageProductSection(section, currentUser).then(
      (resolution) => resolution.items.map(({ product }) => product),
    );
  }

  resolveHomepageProductSection(
    section: import('@repo/shared/core').HomepageProductSectionResolutionInput,
    currentUser?: ProductPricingUser | null,
  ) {
    return this.resolveHomepageProductSectionUseCase.execute(
      section,
      currentUser,
    );
  }

  create(
    dto: CreateProductDto,
    user: ProductRequestUser,
    files?: { images?: Express.Multer.File[] },
  ): Promise<Product & { variants: ProductVariant[] }> {
    return this.createProductUseCase.execute(dto, user, files);
  }

  findAll(
    query: {
      where: Record<string, unknown>;
      skip: number;
      take: number;
      orderBy:
        | Record<string, 'asc' | 'desc'>
        | Record<string, 'asc' | 'desc'>[];
    },
    currentUser?: ProductPricingUser | null,
  ) {
    return this.listProductsUseCase.execute(query, currentUser);
  }

  findFeed(
    query: { where: Record<string, unknown>; take: number },
    options: {
      cursor?: string;
      sortBy: ProductFeedSortField;
      direction: ProductFeedSortDirection;
    },
    currentUser?: ProductPricingUser | null,
  ) {
    return this.listProductFeedUseCase.execute(query, options, currentUser);
  }

  findRelated(
    productId: string,
    limit: number,
    currentUser?: ProductPricingUser | null,
  ) {
    return this.listRelatedProductsUseCase.execute(
      productId,
      limit,
      currentUser,
    );
  }

  findOne(
    id: string,
    currentUser?: ProductPricingUser | null,
    includeDiscount = false,
  ): Promise<Product> {
    return this.getProductUseCase.findById(id, currentUser, includeDiscount);
  }

  findBySlug(
    slug: string,
    currentUser?: ProductPricingUser | null,
    includeDiscount = false,
  ): Promise<Product> {
    return this.getProductUseCase.findBySlug(
      slug,
      currentUser,
      includeDiscount,
    );
  }

  update(
    id: string,
    dto: UpdateProductDto,
    user: ProductRequestUser,
    files?: { images?: Express.Multer.File[] },
  ): Promise<Product> {
    return this.updateProductUseCase.execute(id, dto, user, files);
  }

  remove(id: string): Promise<void> {
    return this.removeProductUseCase.execute(id);
  }

  hardRemove(id: string): Promise<void> {
    return this.hardDeleteProductUseCase.execute(id);
  }

  getProductsPopular() {
    return this.getPopularProductsUseCase.execute();
  }

  recordView(id: string, visitorId: string) {
    return this.recordProductViewUseCase.execute(id, visitorId);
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

  exportExcel(filters?: {
    status?: product_status;
    category_id?: string;
    brand_id?: string;
    q?: string;
    fields?: string[];
  }): Promise<{ buffer: Buffer; fileName: string }> {
    return this.exportProductsUseCase.execute(filters);
  }
}

import { Injectable } from '@nestjs/common';
import { RedisService } from 'app/database/redis/redis.service';
import { ProductRepository } from '../repositories/product.repository';

const PRODUCT_VIEW_DEDUP_TTL_SECONDS = 60 * 60;

@Injectable()
export class RecordProductViewUseCase {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly redisService: RedisService,
  ) {}

  async execute(productId: string, visitorId: string) {
    const key = `product-view:${productId}:${visitorId}`;
    const acquired = await this.redisService
      .getClient()
      .set(key, '1', 'EX', PRODUCT_VIEW_DEDUP_TTL_SECONDS, 'NX');

    if (acquired !== 'OK') {
      return { counted: false };
    }

    try {
      const product =
        await this.productRepository.incrementViewCount(productId);
      return { counted: true, view_count: product.view_count };
    } catch (error) {
      await this.redisService.del(key);
      throw error;
    }
  }
}

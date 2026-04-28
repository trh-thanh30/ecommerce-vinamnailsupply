import { Injectable, NotFoundException } from '@nestjs/common';
import { ProductRepository } from '../repository/product.repository';
import { canAccessInactiveProducts } from './product-business-rules';

@Injectable()
export class RemoveProductUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute(id: string): Promise<void> {
    const product = await this.productRepository.findOneForAccess(
      id,
      canAccessInactiveProducts({ role: 'ADMIN' as any }),
    );
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const deletedAt = new Date();
    const tag = `_del_${Date.now()}`;

    await this.productRepository.transaction(async (tx) => {
      await this.productRepository.update(
        id,
        {
          is_deleted: true,
          deleted_at: deletedAt,
          name: `${product.name}${tag}`,
          slug: `${product.slug}${tag}`,
          sku: product.sku ? `${product.sku}${tag}` : undefined,
        },
        tx,
      );

      const activeVariants =
        await this.productRepository.findActiveVariantsForProduct(id, tx);

      await Promise.all(
        activeVariants.map((variant) =>
          tx.productVariant.update({
            where: { id: variant.id },
            data: {
              is_deleted: true,
              deleted_at: deletedAt,
              sku: `${variant.sku}${tag}`,
              name: `${variant.name} (DELETED)`,
            },
          }),
        ),
      );
    });
  }
}

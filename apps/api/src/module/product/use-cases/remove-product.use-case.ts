import { Injectable } from '@nestjs/common';
import { user_role } from '@prisma/client';
import { NotFoundError } from 'app/common/response';
import { ProductRepository } from '../repositories/product.repository';
import { canAccessInactiveProducts } from './product-business-rules';

@Injectable()
export class RemoveProductUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute(id: string): Promise<void> {
    const product = await this.productRepository.findOneForAccess(
      id,
      canAccessInactiveProducts({ role: user_role.ADMIN }),
    );
    if (!product) {
      throw new NotFoundError('Product not found');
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

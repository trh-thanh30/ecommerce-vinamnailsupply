import { Injectable } from '@nestjs/common';
import { GenerateProductSkuUseCase } from 'app/module/product/use-cases/generate-sku.use-case';
import { ProductImportDraftItem } from '../types/product-import.types';

@Injectable()
export class AssignProductImportSkusUseCase {
  constructor(private readonly generateSkuUseCase: GenerateProductSkuUseCase) {}

  async execute(items: ProductImportDraftItem[]) {
    const missingSkuCount = items.reduce((count, item) => {
      const productCount = item.product.sku ? 0 : 1;
      const variantCount = item.variants.filter(
        (variant) => !variant.sku,
      ).length;
      return count + productCount + variantCount;
    }, 0);

    if (!missingSkuCount) return items;

    const generatedSkus =
      await this.generateSkuUseCase.generateSkuBatch(missingSkuCount);
    let skuIndex = 0;

    return items.map((item) => {
      const productSku = item.product.sku || generatedSkus[skuIndex++];

      return {
        ...item,
        product: {
          ...item.product,
          sku: productSku,
        },
        variants: item.variants.map((variant) => ({
          ...variant,
          sku: variant.sku || generatedSkus[skuIndex++],
        })),
      };
    });
  }
}

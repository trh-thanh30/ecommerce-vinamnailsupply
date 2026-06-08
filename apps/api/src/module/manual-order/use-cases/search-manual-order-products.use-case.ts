import { Injectable } from '@nestjs/common';
import { customer_tier } from '@prisma/client';
import { resolveEffectivePrice } from 'app/common/helpers/price.util';
import { clampSuggestionLimit } from '../manual-order.mapper';
import { ManualOrderRepository } from '../repository/manual-order.repository';

@Injectable()
export class SearchManualOrderProductsUseCase {
  constructor(private readonly manualOrderRepository: ManualOrderRepository) {}

  async execute(q: string, customerId?: string, limit = 8) {
    const query = q.trim();

    if (!query) {
      return [];
    }

    const customer = customerId
      ? await this.manualOrderRepository.findCustomer(customerId)
      : null;
    const tier = customer?.customer_tier ?? customer_tier.MEMBER;
    const products = await this.manualOrderRepository.searchProducts(
      query,
      clampSuggestionLimit(limit),
    );

    return products.flatMap((product) => {
      const baseOption = {
        product_id: product.id,
        variant_id: null,
        label: product.name,
        name: product.name,
        sku: product.sku,
        image_url: product.images[0] ?? null,
        attributes: {},
        unit_price: resolveEffectivePrice({
          basePrice: product.base_price,
          salePrice: product.sale_price,
          wholesalePrice: product.wholesale_price,
          customerTier: tier,
        }),
        quantity_available: product.quantity,
        tax_category_id: product.tax_category_id,
        tax_category_code: product.tax_category?.code ?? null,
        tax_category_name: product.tax_category?.name ?? null,
        tax_rate: Number(product.tax_category?.rate ?? 0),
        tax_label: product.tax_category?.name || 'VAT',
      };

      const variantOptions = product.variants.map((variant) => ({
        product_id: product.id,
        variant_id: variant.id,
        label: `${product.name} - ${variant.name}`,
        name: `${product.name} - ${variant.name}`,
        sku: variant.sku,
        image_url: variant.image_url ?? product.images[0] ?? null,
        attributes: variant.attributes as Record<string, unknown>,
        unit_price: resolveEffectivePrice({
          basePrice: product.base_price,
          salePrice: product.sale_price,
          wholesalePrice: product.wholesale_price,
          variantPrice: variant.price,
          variantWholesalePrice: variant.wholesale_price,
          customerTier: tier,
        }),
        quantity_available: variant.quantity,
        tax_category_id: product.tax_category_id,
        tax_category_code: product.tax_category?.code ?? null,
        tax_category_name: product.tax_category?.name ?? null,
        tax_rate: Number(product.tax_category?.rate ?? 0),
        tax_label: product.tax_category?.name || 'VAT',
      }));

      return [baseOption, ...variantOptions];
    });
  }
}

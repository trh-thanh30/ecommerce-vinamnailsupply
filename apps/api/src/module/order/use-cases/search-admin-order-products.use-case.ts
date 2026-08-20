import { Injectable } from '@nestjs/common';
import { customer_tier } from '@prisma/client';
import { resolveEffectivePrice } from 'app/common/helpers/price.util';
import { OrderAdminRepository } from '../repository/order-admin.repository';

function clampSuggestionLimit(limit: number) {
  if (!Number.isFinite(limit)) return 8;
  return Math.min(Math.max(Math.floor(limit), 1), 20);
}

@Injectable()
export class SearchAdminOrderProductsUseCase {
  constructor(private readonly orderAdminRepository: OrderAdminRepository) {}

  async execute(q: string, customerId?: string, limit = 8) {
    const query = q.trim();

    if (!query) {
      return [];
    }

    const customer = customerId
      ? await this.orderAdminRepository.findCustomerForOrder(customerId)
      : null;
    const tier = customer?.customer_tier ?? customer_tier.MEMBER;
    const products = await this.orderAdminRepository.searchProducts(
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

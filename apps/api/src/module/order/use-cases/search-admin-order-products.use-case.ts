import { Injectable } from '@nestjs/common';
import { customer_tier } from '@prisma/client';
import { resolvePrice } from 'app/common/utils/price.util';
import { OrderAdminRepository } from '../repositories/order-admin.repository';

type PriceBookInput = Omit<Parameters<typeof resolvePrice>[0], 'customerTier'>;

function clampSuggestionLimit(limit: number) {
  if (!Number.isFinite(limit)) return 8;
  return Math.min(Math.max(Math.floor(limit), 1), 20);
}

function resolveAdminOrderPriceBook(input: PriceBookInput) {
  const normalPrice = resolvePrice({
    ...input,
    customerTier: customer_tier.MEMBER,
  });
  const wholesalePrice = resolvePrice({
    ...input,
    customerTier: customer_tier.WHOLESALE,
  });

  return {
    normal_unit_price: normalPrice.display_price,
    wholesale_unit_price: wholesalePrice.display_price,
    wholesale_available: wholesalePrice.price_tier === 'WHOLESALE',
  };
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
      const basePriceBook = resolveAdminOrderPriceBook({
        basePrice: product.base_price,
        salePrice: product.sale_price,
        wholesalePrice: product.wholesale_price,
      });
      const baseOption = {
        product_id: product.id,
        variant_id: null,
        label: product.name,
        name: product.name,
        sku: product.sku,
        image_url: product.images[0] ?? null,
        attributes: {},
        unit_price:
          tier === customer_tier.WHOLESALE
            ? basePriceBook.wholesale_unit_price
            : basePriceBook.normal_unit_price,
        ...basePriceBook,
        quantity_available: product.quantity,
        tax_category_id: product.tax_category_id,
        tax_category_code: product.tax_category?.code ?? null,
        tax_category_name: product.tax_category?.name ?? null,
        tax_rate: Number(product.tax_category?.rate ?? 0),
        tax_label: product.tax_category?.name || 'VAT',
      };

      const variantOptions = product.variants.map((variant) => {
        const variantPriceBook = resolveAdminOrderPriceBook({
          basePrice: product.base_price,
          salePrice: product.sale_price,
          wholesalePrice: product.wholesale_price,
          variantPrice: variant.price,
          variantWholesalePrice: variant.wholesale_price,
        });

        return {
          product_id: product.id,
          variant_id: variant.id,
          label: `${product.name} - ${variant.name}`,
          name: `${product.name} - ${variant.name}`,
          sku: variant.sku,
          image_url: variant.image_url ?? product.images[0] ?? null,
          attributes: variant.attributes as Record<string, unknown>,
          unit_price:
            tier === customer_tier.WHOLESALE
              ? variantPriceBook.wholesale_unit_price
              : variantPriceBook.normal_unit_price,
          ...variantPriceBook,
          quantity_available: variant.quantity,
          tax_category_id: product.tax_category_id,
          tax_category_code: product.tax_category?.code ?? null,
          tax_category_name: product.tax_category?.name ?? null,
          tax_rate: Number(product.tax_category?.rate ?? 0),
          tax_label: product.tax_category?.name || 'VAT',
        };
      });

      return [baseOption, ...variantOptions];
    });
  }
}

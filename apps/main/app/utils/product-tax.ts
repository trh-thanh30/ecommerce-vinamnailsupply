import { normalizeVatRate, type Product } from '@repo/shared';

export function hasProductVat(product: Pick<Product, 'tax_category'>) {
  return normalizeVatRate(product.tax_category?.rate) > 0;
}

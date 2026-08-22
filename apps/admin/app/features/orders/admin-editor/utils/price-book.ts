import type { AdminOrderProductSuggestion } from '@/app/features/orders/api/order.api';
import type { AdminOrderPriceBook } from '../model/types';

type PriceBookProduct = Pick<
  AdminOrderProductSuggestion,
  'normal_unit_price' | 'wholesale_unit_price'
>;

export function getPriceBookUnitPrice(product: PriceBookProduct, priceBook: AdminOrderPriceBook) {
  return priceBook === 'WHOLESALE' ? product.wholesale_unit_price : product.normal_unit_price;
}

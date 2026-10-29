import { Injectable } from '@nestjs/common';
import {
  Address,
  Coupon,
  Prisma,
  customer_tier,
  order_status,
  out_of_stock_action,
  tax_mode,
} from '@prisma/client';
import { resolveEffectivePrice } from 'app/common/utils/price.util';
import { OrderRepository } from '../repositories/order.repository';
import { GenerateOrderCodeUseCase } from './gen-code.usecase';
import { buildShippingAddress } from './order-business-rules';
import { ORDER_CODE_PREFIX } from '../utils/order-code-prefix';

type CartItemInput = Prisma.CartItemGetPayload<{
  include: { product: true; variant: true };
}>;

@Injectable()
export class CreateOrderUseCase {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly generateCodeOrder: GenerateOrderCodeUseCase,
  ) {}

  async execute(
    customerId: string,
    address: Address,
    selectedItems: CartItemInput[],
    coupon: Coupon | null,
    subtotal: number,
    discountAmount: number,
    finalShippingFee: number,
    totalAmount: number,
    vatSnapshot:
      | {
          vat_enabled: boolean;
          vat_rate: number;
          vat_label: string;
          vat_amount: number;
          tax_mode: tax_mode;
        }
      | undefined,
    itemTaxSnapshots:
      | Array<{
          cart_item_id: string;
          tax_category_id: string | null;
          tax_category_code: string | null;
          tax_category_name: string | null;
          tax_rate: number;
          tax_amount: number;
          tax_label: string;
        }>
      | undefined,
    note: string | undefined,
    tx: Prisma.TransactionClient,
    outOfStockAction?: out_of_stock_action,
  ) {
    const customerTier = await this.getCustomerTier(customerId, tx);
    const itemTaxByCartItemId = new Map(
      (itemTaxSnapshots ?? []).map((snapshot) => [
        snapshot.cart_item_id,
        snapshot,
      ]),
    );

    const orderCode = await this.generateCodeOrder.generateOrderCode(
      ORDER_CODE_PREFIX.STANDARD,
      tx,
    );

    return this.orderRepository.create(
      {
        order_code: orderCode,
        invoice_number: null,
        invoice_issued_at: null,
        customer_id: customerId,
        address_id: address.id,
        coupon_id: coupon?.id ?? null,
        status: order_status.PENDING,
        receiver_name:
          address.receiver_name || `${address.first_name} ${address.last_name}`,
        email: address.email ?? null,
        receiver_phone: address.phone || '',
        shipping_address: buildShippingAddress(address),
        zip_code: address.postal_code,
        subtotal: new Prisma.Decimal(subtotal),
        discount_amount: new Prisma.Decimal(discountAmount),
        shipping_fee: new Prisma.Decimal(finalShippingFee),
        vat_enabled: vatSnapshot?.vat_enabled ?? false,
        vat_rate: new Prisma.Decimal(vatSnapshot?.vat_rate ?? 0),
        vat_label: vatSnapshot?.vat_label || 'VAT',
        vat_amount: new Prisma.Decimal(vatSnapshot?.vat_amount ?? 0),
        tax_mode: vatSnapshot?.tax_mode ?? tax_mode.INCLUDED,
        total_amount: new Prisma.Decimal(totalAmount),
        note: note ?? null,
        out_of_stock_action:
          outOfStockAction ?? out_of_stock_action.CONTACT_CUSTOMER,
        items: {
          create: selectedItems.map((item, position) => {
            const unitPrice = resolveEffectivePrice({
              variantPrice: item.variant?.price,
              variantWholesalePrice: item.variant?.wholesale_price,
              salePrice: item.product.sale_price,
              basePrice: item.product.base_price,
              wholesalePrice: item.product.wholesale_price,
              customerTier,
            });
            const taxSnapshot = itemTaxByCartItemId.get(item.id);

            return {
              product_id: item.product_id,
              variant_id: item.variant_id ?? null,
              name: item.variant
                ? `${item.product.name} - ${item.variant.name}`
                : item.product.name,
              sku: item.variant?.sku ?? item.product.sku ?? null,
              attributes: item.variant?.attributes ?? {},
              image_url:
                item.variant?.image_url ?? item.product.images?.[0] ?? null,
              unit_price: new Prisma.Decimal(unitPrice),
              quantity: item.quantity,
              total_price: new Prisma.Decimal(unitPrice * item.quantity),
              line_note: null,
              position,
              tax_category_id: taxSnapshot?.tax_category_id ?? null,
              tax_category_code: taxSnapshot?.tax_category_code ?? null,
              tax_category_name: taxSnapshot?.tax_category_name ?? null,
              tax_rate: new Prisma.Decimal(taxSnapshot?.tax_rate ?? 0),
              tax_amount: new Prisma.Decimal(taxSnapshot?.tax_amount ?? 0),
              tax_label: taxSnapshot?.tax_label ?? 'VAT',
            };
          }),
        },
      },
      tx,
    );
  }

  private async getCustomerTier(
    customerId: string,
    tx?: Prisma.TransactionClient,
  ) {
    const customer = await this.orderRepository.findCustomerTier(
      customerId,
      tx,
    );

    return customer?.customer_tier ?? customer_tier.MEMBER;
  }
}

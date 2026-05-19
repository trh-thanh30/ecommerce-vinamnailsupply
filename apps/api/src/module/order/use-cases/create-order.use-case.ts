import { Injectable } from '@nestjs/common';
import {
  Address,
  Coupon,
  Prisma,
  customer_tier,
  order_status,
  out_of_stock_action,
} from '@prisma/client';
import { resolveEffectivePrice } from 'app/common/helpers/price.util';
import { OrderRepository } from '../repository/order.repository';
import { GenerateOrderCodeUseCase } from './gen-code.usecase';
import { buildShippingAddress } from './order-business-rules';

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
    note?: string,
    tx?: Prisma.TransactionClient,
    outOfStockAction?: out_of_stock_action,
  ) {
    const customerTier = await this.getCustomerTier(customerId, tx);

    return this.orderRepository.create(
      {
        order_code: await this.generateCodeOrder.generateOrderCode(),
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
        total_amount: new Prisma.Decimal(totalAmount),
        note: note ?? null,
        out_of_stock_action:
          outOfStockAction ?? out_of_stock_action.CONTACT_CUSTOMER,
        items: {
          create: selectedItems.map((item) => {
            const unitPrice = resolveEffectivePrice({
              variantPrice: item.variant?.price,
              variantWholesalePrice: item.variant?.wholesale_price,
              salePrice: item.product.sale_price,
              basePrice: item.product.base_price,
              wholesalePrice: item.product.wholesale_price,
              customerTier,
            });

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

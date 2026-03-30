import { Injectable } from '@nestjs/common';
import { Address, Coupon, order_status, Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { GenerateOrderCodeUseCase } from 'app/module/order/use-case/gen-code.usercase';

// 2. Define the resulting type using Prisma.UserGetPayload
type CartItemInput = Prisma.CartItemGetPayload<{
  include: { product: true; variant: true };
}>;
@Injectable()
export class OrderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly generateCodeOrder: GenerateOrderCodeUseCase,
  ) {}

  async createOrder(
    userId: string,
    address: Address,
    selectedItems: CartItemInput[],
    coupon: Coupon | null,
    subtotal: number,
    discountAmount: number,
    finalShippingFee: number,
    totalAmount: number,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx || this.prisma;
    const order = await client.order.create({
      data: {
        order_code: await this.generateCodeOrder.generateOrderCode(),
        user_id: userId,
        address_id: address.id,
        coupon_id: coupon?.id ?? null,
        status: order_status.PENDING,
        receiver_name:
          address.receiver_name || `${address.first_name} ${address.last_name}`,
        receiver_phone: address.phone || '',
        shipping_address: [
          address.city,
          address.state,
          address.postal_code,
          address.country,
        ]
          .filter(Boolean)
          .join(', '),
        zip_code: address.postal_code,
        subtotal: new Prisma.Decimal(subtotal),
        discount_amount: new Prisma.Decimal(discountAmount),
        shipping_fee: new Prisma.Decimal(finalShippingFee),
        total_amount: new Prisma.Decimal(totalAmount),
        items: {
          create: selectedItems.map((item) => {
            const unitPrice = Number(
              item.variant?.price ?? item.product.base_price,
            );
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
    });

    return order;
  }
  async findAll(
    userId: string,
    query: {
      where: Record<string, unknown>;
      skip: number;
      take: number;
      orderBy: Record<string, 'asc' | 'desc'>;
    },
  ) {
    const { where, skip, take, orderBy } = query;

    const finalWhere = {
      ...where,
      user_id: userId,
    };

    const [data, total] = await Promise.all([
      this.prisma.order.findMany({
        where: finalWhere,
        take,
        skip,
        orderBy,
        include: {
          items: true,
        },
      }),
      this.prisma.order.count({ where: finalWhere }),
    ]);

    return {
      data,
      pagination: {
        total,
        page: Math.floor(skip / take) + 1,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    };
  }
  async findOne(id: string, userId: string) {
    return this.prisma.order.findUnique({
      where: { id, user_id: userId },
      include: {
        items: true,
      },
    });
  }
}

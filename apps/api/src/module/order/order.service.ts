import { Injectable } from '@nestjs/common';
import {
  Address,
  Coupon,
  customer_tier,
  order_status,
  Prisma,
} from '@prisma/client';
import { resolveEffectivePrice } from 'app/common/helpers/price.util';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { GenerateOrderCodeUseCase } from 'app/module/order/use-case/gen-code.usercase';

type CartItemInput = Prisma.CartItemGetPayload<{
  include: { product: true; variant: true };
}>;

type ShippingAddressInput = Pick<
  Address,
  | 'company'
  | 'email'
  | 'receiver_name'
  | 'first_name'
  | 'last_name'
  | 'phone'
  | 'address_line1'
  | 'address_line2'
  | 'city'
  | 'state'
  | 'postal_code'
  | 'country'
  | 'note'
>;

export function buildShippingAddress(address: ShippingAddressInput) {
  return [
    address.company,
    address.address_line1,
    address.address_line2,
    address.city,
    address.state,
    address.postal_code,
    address.country,
  ]
    .map((part) => part?.trim())
    .filter(Boolean)
    .filter((part, index, parts) => parts.indexOf(part) === index)
    .join(', ');
}

@Injectable()
export class OrderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly generateCodeOrder: GenerateOrderCodeUseCase,
  ) {}

  async createOrder(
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
  ) {
    const client = tx || this.prisma;
    const customerTier = await this.getCustomerTier(customerId, client);
    const order = await client.order.create({
      data: {
        order_code: await this.generateCodeOrder.generateOrderCode(),
        customer_id: customerId,
        address_id: address.id,
        coupon_id: coupon?.id ?? null,
        status: order_status.PENDING,
        receiver_name:
          address.receiver_name || `${address.first_name} ${address.last_name}`,
        receiver_phone: address.phone || '',
        shipping_address: buildShippingAddress(address),
        zip_code: address.postal_code,
        subtotal: new Prisma.Decimal(subtotal),
        discount_amount: new Prisma.Decimal(discountAmount),
        shipping_fee: new Prisma.Decimal(finalShippingFee),
        total_amount: new Prisma.Decimal(totalAmount),
        note: note ?? null,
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
    });

    return order;
  }

  async findAll(
    customerId: string,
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
      customer_id: customerId,
    };

    const [data, total] = await Promise.all([
      this.prisma.order.findMany({
        where: finalWhere,
        take,
        skip,
        orderBy,
        include: {
          items: {
            include: {
              product: {
                select: {
                  slug: true,
                },
              },
            },
          },
          payments: {
            orderBy: {
              created_at: 'desc',
            },
          },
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

  async findOne(id: string, customerId: string) {
    return this.prisma.order.findUnique({
      where: { id, customer_id: customerId },
      include: {
        items: {
          include: {
            product: {
              select: {
                slug: true,
              },
            },
          },
        },
        payments: {
          orderBy: {
            created_at: 'desc',
          },
        },
      },
    });
  }

  private async getCustomerTier(
    customerId: string,
    client: Prisma.TransactionClient | PrismaService,
  ) {
    const customer = await client.customer.findUnique({
      where: { id: customerId },
      select: { user: { select: { customer_tier: true } } },
    });

    return customer?.user?.customer_tier ?? customer_tier.MEMBER;
  }
}

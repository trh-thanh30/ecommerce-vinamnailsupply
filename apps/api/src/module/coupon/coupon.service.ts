import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Coupon, coupon_type, discount_target, Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CreateCouponDto, UpdateCouponDto } from './dto/coupon.dto';

@Injectable()
export class CouponService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCouponDto) {
    const { product_ids, category_ids, ...data } = dto;
    return this.prisma.coupon.create({
      data: {
        ...data,
        discount_value: new Prisma.Decimal(dto.discount_value),
        max_discount: dto.max_discount
          ? new Prisma.Decimal(dto.max_discount)
          : null,
        min_order_value: dto.min_order_value
          ? new Prisma.Decimal(dto.min_order_value)
          : null,
        products: product_ids
          ? { connect: product_ids.map((id) => ({ id })) }
          : undefined,
        categories: category_ids
          ? { connect: category_ids.map((id) => ({ id })) }
          : undefined,
      },
      include: {
        products: true,
        categories: true,
      },
    });
  }

  async findAll(query: {
    where: Record<string, unknown>;
    skip: number;
    take: number;
    orderBy: Record<string, 'asc' | 'desc'>;
  }) {
    const { where, skip, take, orderBy } = query;

    const finalWhere = {
      ...where,
      is_active: true,
    };

    const [data, total] = await Promise.all([
      this.prisma.coupon.findMany({
        where: finalWhere,
        take,
        skip,
        orderBy,
        include: {
          products: true,
          categories: true,
        },
      }),
      this.prisma.coupon.count({ where: finalWhere }),
    ]);

    return {
      data,
      pagination: {
        total,
        page: skip ? Math.floor(skip / (take || 10)) + 1 : 1,
        limit: take || 10,
        totalPages: take ? Math.ceil(total / take) : 1,
      },
    };
  }

  async findOne(id: string) {
    const coupon = await this.prisma.coupon.findUnique({
      where: { id },
      include: {
        products: true,
        categories: true,
      },
    });
    if (!coupon) throw new NotFoundException('Coupon not found');
    return coupon;
  }

  async update(id: string, dto: UpdateCouponDto) {
    await this.findOne(id);
    const { product_ids, category_ids, ...data } = dto;
    return this.prisma.coupon.update({
      where: { id },
      data: {
        ...data,
        discount_value: dto.discount_value
          ? new Prisma.Decimal(dto.discount_value)
          : undefined,
        max_discount:
          dto.max_discount !== undefined
            ? dto.max_discount
              ? new Prisma.Decimal(dto.max_discount)
              : null
            : undefined,
        min_order_value:
          dto.min_order_value !== undefined
            ? dto.min_order_value
              ? new Prisma.Decimal(dto.min_order_value)
              : null
            : undefined,
        products: product_ids
          ? { set: product_ids.map((id) => ({ id })) }
          : undefined,
        categories: category_ids
          ? { set: category_ids.map((id) => ({ id })) }
          : undefined,
      },
      include: {
        products: true,
        categories: true,
      },
    });
  }

  async deactivate(id: string) {
    await this.findOne(id);
    return this.prisma.coupon.update({
      where: { id },
      data: { is_active: false },
    });
  }

  /**
   * Validate coupon for checkout
   * @param code Coupon code
   * @param customerId Customer ID
   * @param subtotal Order subtotal
   * @param items Items to apply discount to (required for target-based filtering)
   * @param tx Optional transaction client
   */
  async validateCoupon(
    code: string,
    customerId: string,
    subtotal: number,
    items: { product_id: string; category_id: string; total_price: number }[],
    tx?: Prisma.TransactionClient,
  ): Promise<{ coupon: Coupon; applicable_subtotal: number }> {
    const prisma = tx || this.prisma;

    const coupon = await prisma.coupon.findUnique({
      where: { code },
      include: {
        products: true,
        categories: true,
      },
    });

    if (!coupon) {
      throw new NotFoundException('Coupon code is invalid');
    }

    // 1. Check is_active
    if (!coupon.is_active) {
      throw new BadRequestException('Coupon is no longer active');
    }

    const now = new Date();

    // 2. Check start_at
    if (coupon.start_at && coupon.start_at > now) {
      throw new BadRequestException('Coupon is not yet valid');
    }

    // 3. Check end_at
    if (coupon.end_at && coupon.end_at < now) {
      throw new BadRequestException('Coupon has expired');
    }

    // 4. Check usage_limit
    if (
      coupon.usage_limit !== null &&
      coupon.usage_count >= coupon.usage_limit
    ) {
      throw new BadRequestException('Coupon usage limit reached');
    }

    // 5. Check order subtotal >= min_order_value
    if (
      coupon.min_order_value &&
      new Prisma.Decimal(subtotal).lessThan(coupon.min_order_value)
    ) {
      throw new BadRequestException(
        `Minimum order value of ${coupon.min_order_value.toString()} required`,
      );
    }

    // 6. Check per_user_limit via CouponUsage
    const customerUsageCount = await prisma.couponUsage.count({
      where: {
        customer_id: customerId,
        coupon_id: coupon.id,
      },
    });

    if (customerUsageCount >= coupon.per_user_limit) {
      throw new BadRequestException(
        'You have reached the usage limit for this coupon',
      );
    }

    // 7. Filter items by target and calculate applicable subtotal
    let applicableSubtotal = subtotal;

    if (coupon.target === discount_target.PRODUCT) {
      const products = coupon['products'];
      const allowedProductIds = products.map((p) => p.id);
      const filteredItems = items.filter((item) =>
        allowedProductIds.includes(item.product_id),
      );

      if (filteredItems.length === 0) {
        throw new BadRequestException(
          'This coupon is not applicable to any products in your cart',
        );
      }

      applicableSubtotal = filteredItems.reduce(
        (sum, item) => sum + item.total_price,
        0,
      );
    } else if (coupon.target === discount_target.CATEGORY) {
      const categories = coupon['categories'];
      const allowedCategoryIds = categories.map((c) => c.id);
      const filteredItems = items.filter((item) =>
        allowedCategoryIds.includes(item.category_id),
      );

      if (filteredItems.length === 0) {
        throw new BadRequestException(
          'This coupon is not applicable to any categories in your cart',
        );
      }

      applicableSubtotal = filteredItems.reduce(
        (sum, item) => sum + item.total_price,
        0,
      );
    }

    return { coupon, applicable_subtotal: applicableSubtotal };
  }

  /**
   * Apply coupon usage record and increment count
   */
  async applyCoupon(
    couponId: string,
    customerId: string,
    orderId: string,
    tx: Prisma.TransactionClient,
  ) {
    // 1. Increment usage_count
    await tx.coupon.update({
      where: { id: couponId },
      data: { usage_count: { increment: 1 } },
    });

    // 2. Create usage record
    return tx.couponUsage.create({
      data: {
        coupon_id: couponId,
        customer_id: customerId,
        order_id: orderId,
      },
    });
  }

  /**
   * Calculate discount amount
   */
  calculateDiscount(
    coupon: Coupon,
    subtotal: number,
    shippingFee: number,
  ): number {
    let discount = 0;
    const subtotalDec = new Prisma.Decimal(subtotal);
    const discountValueDec = new Prisma.Decimal(coupon.discount_value);

    switch (coupon.type) {
      case coupon_type.PERCENTAGE:
        discount = subtotalDec.mul(discountValueDec).div(100).toNumber();

        if (coupon.max_discount) {
          const maxDiscount = new Prisma.Decimal(
            coupon.max_discount,
          ).toNumber();
          discount = Math.min(discount, maxDiscount);
        }
        break;

      case coupon_type.FIXED:
        discount = discountValueDec.toNumber();
        break;

      case coupon_type.FREE_SHIP:
        discount = shippingFee;
        break;

      default:
        discount = 0;
    }

    // Total discount cannot exceed subtotal (except for free ship which affects shipping fee separately in some models,
    // but here we return discountAmount to be subtracted from total)
    return Math.min(discount, subtotal + shippingFee);
  }

  /**
   * Wrapper gộp validate + calculate để PaymentService dùng 1 lần call.
   * Trả về đủ thông tin để tạo Order.
   */
  async validateAndCalc(
    code: string,
    customerId: string,
    subtotal: number,
    shippingFee: number,
    items: { product_id: string; category_id: string; total_price: number }[],
    tx?: Prisma.TransactionClient,
  ): Promise<{
    coupon: Coupon;
    discountAmount: number;
    finalShippingFee: number;
    applicableSubtotal: number;
  }> {
    const { coupon, applicable_subtotal } = await this.validateCoupon(
      code,
      customerId,
      subtotal,
      items,
      tx,
    );

    const discountAmount = this.calculateDiscount(
      coupon,
      applicable_subtotal,
      shippingFee,
    );

    // FREE_SHIP → shipping về 0, discount = 0 trừ vào tiền hàng
    const finalShippingFee =
      coupon.type === coupon_type.FREE_SHIP ? 0 : shippingFee;

    return {
      coupon,
      discountAmount,
      finalShippingFee,
      applicableSubtotal: applicable_subtotal,
    };
  }
}

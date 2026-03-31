import { Injectable, Logger } from '@nestjs/common';
import {
  Address,
  Coupon,
  payment_method,
  payment_status,
  Prisma,
} from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AddressService } from 'app/module/address/address.service';
import { CartService } from 'app/module/cart/cart.service';
import { CouponService } from 'app/module/coupon/coupon.service';
import { ShippingFeeService } from 'app/module/shipping-fee/shipping-fee.service';
import Stripe from 'stripe';
import { OrderService } from './../order/order.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
// stripeConfig import removed as it is now unused in this service.

@Injectable()
export class PaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cartService: CartService,
    private readonly couponService: CouponService,
    private readonly shippingFeeService: ShippingFeeService,
    private readonly addressService: AddressService,
    private readonly orderService: OrderService,
    private readonly stripe: Stripe,
    private readonly logger: Logger,
  ) {}
  async createPaymentIntent(dto: CreatePaymentDto, userId: string) {
    let order_id = dto.order_id;
    let order_code = '';
    let totalAmount = 0;

    if (order_id) {
      // ── Kịch bản 2: Retry Payment ───────────────────────────────────
      const order = await this.prisma.order.findUnique({
        where: { id: order_id, user_id: userId },
      });
      if (!order) {
        throw new NotFoundError('Order not found');
      }
      if (order.status !== 'PENDING') {
        throw new BadRequestError(
          'Only PENDING orders can be retried for payment',
        );
      }
      totalAmount = Number(order.total_amount);
      order_code = order.order_code;
    } else {
      // ── Kịch bản 1: Giỏ hàng mới (Tạo Order trước) ──────────────────
      if (!dto.selected_item_ids || dto.selected_item_ids.length === 0) {
        throw new BadRequestError(
          'Must select at least 1 product (or provide order_id)',
        );
      }

      const { selectedItems, subtotal } =
        await this.cartService.getSelectedItemsWithTotals(
          userId,
          dto.selected_item_ids,
        );

      let address: Address;
      if (dto.address_id) {
        address = await this.resolveAddress(userId, dto.address_id);
      } else if (dto.address_line1) {
        address = await this.addressService.create(userId, {
          receiver_name: `${dto.first_name} ${dto.last_name}`,
          first_name: dto.first_name || '',
          last_name: dto.last_name || '',
          phone: dto.phone || '',
          email: dto.email || '',
          address_line1: dto.address_line1,
          address_line2: dto.address_line2,
          city: dto.city || '',
          state: dto.state,
          country: dto.country || 'GB',
          postal_code: dto.postal_code || '',
          is_default: false,
        });
      } else {
        address = await this.resolveAddress(userId, undefined);
      }

      const shippingFee = await this.shippingFeeService.calculateFee({
        country: address.country,
        area: address.city,
        orderValue: subtotal,
      });

      let discountAmount = 0;
      let finalShippingFee = shippingFee;
      let coupon: Coupon | null = null;

      if (dto.coupon_code) {
        const result = await this.couponService.validateAndCalc(
          dto.coupon_code,
          userId,
          subtotal,
          shippingFee,
          selectedItems.map((item) => ({
            product_id: item.product_id,
            category_id: item.product.category_id,
            total_price:
              item.quantity *
              Number(item.variant?.price ?? item.product.base_price),
          })),
        );
        coupon = result.coupon;
        discountAmount = result.discountAmount;
        finalShippingFee = result.finalShippingFee;
      }

      totalAmount = subtotal - discountAmount + finalShippingFee;

      // Phase 1: Persist Order vào DB trong transaction
      const order = await this.prisma.$transaction(async (tx) => {
        const newOrder = await this.orderService.createOrder(
          userId,
          address,
          selectedItems,
          coupon,
          subtotal,
          discountAmount,
          finalShippingFee,
          totalAmount,
          tx,
        );

        if (coupon) {
          await this.couponService.applyCoupon(
            coupon.id,
            userId,
            newOrder.id,
            tx,
          );
        }

        return newOrder;
      });

      order_id = order.id;
      order_code = order.order_code;
      // Đặc biệt KHÔNG XÓA GIỎ HÀNG Ở ĐÂY để cho phép retry
    }

    // Nếu là COD, không gọi Stripe, tạo Payment PENDING và xóa Cart ngay
    if (dto.payment_method === payment_method.CASH_ON_DELIVERY) {
      const payment = await this.prisma.payment.create({
        data: {
          order_id: order_id,
          status: payment_status.PENDING,
          amount: new Prisma.Decimal(totalAmount),
          transaction_id: `cod_${order_id}`,
          client_secret: null,
          gateway_ref: `cod_${order_id}`,
        },
      });

      if (dto.selected_item_ids && dto.selected_item_ids.length > 0) {
        await this.prisma.cartItem.deleteMany({
          where: { id: { in: dto.selected_item_ids } },
        });
      }

      return { order: { id: order_id, order_code }, payment };
    }

    // ── Phase 2: Gọi Stripe tạo intent (độc lập ngoài DB Tx) ──────
    const intent = await this.stripe.paymentIntents.create({
      amount: Math.round(totalAmount * 100),
      currency: 'gbp',
      automatic_payment_methods: { enabled: true },
      metadata: { user_id: userId, order_id: order_id },
    });

    // ── Phase 3: Tạo mới bản ghi Payment cho Stripe ───────────────
    const payment = await this.prisma.payment.create({
      data: {
        order_id: order_id,
        status: payment_status.PENDING,
        amount: new Prisma.Decimal(totalAmount),
        transaction_id: intent.id,
        client_secret: intent.client_secret,
        gateway_ref: intent.id,
      },
    });

    return {
      order: { id: order_id, order_code },
      payment,
    };
  }

  findAll() {
    return `This action returns all payment`;
  }

  findOne(id: number) {
    return `This action returns a #${id} payment`;
  }

  remove(id: number) {
    return `This action removes a #${id} payment`;
  }

  /**
   * Resolve địa chỉ giao hàng theo thứ tự ưu tiên:
   * 1. address_id được chỉ định → validate thuộc user
   * 2. Default address
   * 3. Address đầu tiên trong danh sách
   * 4. Không có address → throw
   */
  private async resolveAddress(
    userId: string,
    addressId: string | undefined,
    tx?: Prisma.TransactionClient,
  ) {
    const addresses = await this.addressService.listUserAddresses(userId, tx);

    if (!addresses.length) {
      throw new BadRequestError(
        'You do not have a shipping address. Please add an address before placing an order.',
      );
    }

    if (addressId) {
      const found = addresses.find((a) => a.id === addressId);
      if (!found) {
        throw new NotFoundError(
          'Address not found or does not belong to your account.',
        );
      }
      return found;
    }

    // Ưu tiên default address, fallback về đầu tiên
    return addresses.find((a) => a.is_default) ?? addresses[0];
  }
}

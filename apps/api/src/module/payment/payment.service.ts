import { Injectable, Logger } from '@nestjs/common';
import { Address, Coupon, payment_status, Prisma } from '@prisma/client';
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
    // ── Phase 1: Tính toán trước transaction ──────────────────────
    const { cart, selectedItems, subtotal } =
      await this.cartService.getSelectedItemsWithTotals(
        userId,
        dto.selected_item_ids,
      );

    // Resolve Address: Nếu có address_id thì dùng, nếu không thì tạo mới từ manual fields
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

    const totalAmount = subtotal - discountAmount + finalShippingFee;

    // ── Phase 2: Tạo Stripe intent TRƯỚC transaction ──────────────
    // Stripe không thể rollback → phải tạo trước, cancel nếu DB fail
    const intent = await this.stripe.paymentIntents.create({
      amount: Math.round(totalAmount * 100),
      currency: 'gbp',
      automatic_payment_methods: { enabled: true },
      metadata: { user_id: userId }, // chưa có order_id lúc này
    });

    // ── Phase 3: Persist vào DB trong transaction ─────────────────
    try {
      return await this.prisma.$transaction(async (tx) => {
        const order = await this.orderService.createOrder(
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

        // Gắn order_id vào intent sau khi có order
        await this.stripe.paymentIntents.update(intent.id, {
          metadata: { order_id: order.id },
        });

        const payment = await tx.payment.create({
          data: {
            order_id: order.id,
            status: payment_status.PENDING,
            amount: new Prisma.Decimal(totalAmount),
            transaction_id: intent.id,
            client_secret: intent.client_secret,
            gateway_ref: intent.id,
          },
        });

        if (coupon) {
          await this.couponService.applyCoupon(coupon.id, userId, order.id, tx);
        }

        await this.cartService.removeSelectedItems(
          cart.id,
          dto.selected_item_ids,
          tx,
        );

        return { order, payment };
      });
    } catch (error) {
      // ── Rollback Stripe nếu DB transaction fail ──────────────────
      await this.stripe.paymentIntents.cancel(intent.id).catch((stripeErr) => {
        this.logger.error(
          `Failed to cancel Stripe intent ${intent.id} after DB rollback`,
          stripeErr,
        );
      });

      throw error;
    }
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
        'Bạn chưa có địa chỉ giao hàng. Vui lòng thêm địa chỉ trước khi đặt hàng.',
      );
    }

    if (addressId) {
      const found = addresses.find((a) => a.id === addressId);
      if (!found) {
        throw new NotFoundError(
          'Địa chỉ không tồn tại hoặc không thuộc tài khoản của bạn.',
        );
      }
      return found;
    }

    // Ưu tiên default address, fallback về đầu tiên
    return addresses.find((a) => a.is_default) ?? addresses[0];
  }
}

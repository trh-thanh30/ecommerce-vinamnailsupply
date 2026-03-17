import { Injectable, Logger } from '@nestjs/common';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CartService } from 'app/module/cart/cart.service';
import { CouponService } from 'app/module/coupon/coupon.service';
import { ShippingFeeService } from 'app/module/shipping-fee/shipping-fee.service';
import { AddressService } from 'app/module/address/address.service';
import { Coupon, order_status, payment_status, Prisma } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { GenerateOrderCodeUseCase } from 'app/module/order/use-case/gen-code.usercase';
import Stripe from 'stripe';
// stripeConfig import removed as it is now unused in this service.

@Injectable()
export class PaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cartService: CartService,
    private readonly couponService: CouponService,
    private readonly shippingFeeService: ShippingFeeService,
    private readonly addressService: AddressService,
    private readonly generateCodeOrder: GenerateOrderCodeUseCase,
    private readonly stripe: Stripe,
    private readonly logger: Logger,
  ) {}
  async createPaymentIntent(
    dto: CreatePaymentDto,
    userId: string,
    guestId?: string,
  ) {
    // ── Phase 1: Tính toán trước transaction ──────────────────────
    const { cart, selectedItems, subtotal } =
      await this.cartService.getSelectedItemsWithTotals(
        userId,
        guestId,
        dto.selected_item_ids,
      );

    const address = await this.resolveAddress(userId, dto.address_id);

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
        const order = await tx.order.create({
          data: {
            order_code: await this.generateCodeOrder.generateOrderCode(),
            user_id: userId,
            address_id: address.id,
            coupon_id: coupon?.id ?? null,
            status: order_status.PENDING,
            receiver_name: address.receiver_name,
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

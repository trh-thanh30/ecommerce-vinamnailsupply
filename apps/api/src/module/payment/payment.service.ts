import { Injectable, Logger } from '@nestjs/common';
import {
  Address,
  Coupon,
  order_status,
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

  async createPaymentIntent(dto: CreatePaymentDto, customerId: string) {
    let order_id = dto.order_id;
    let order_code = '';
    let totalAmount = 0;

    if (order_id) {
      // ── Scenario 2: Retry Payment ───────────────────────────────────
      const order = await this.prisma.order.findUnique({
        where: { id: order_id, customer_id: customerId },
      });
      if (!order) {
        throw new NotFoundError('Order not found');
      }
      if (order.status !== order_status.PENDING) {
        throw new BadRequestError(
          'Only PENDING orders can be retried for payment',
        );
      }
      totalAmount = Number(order.total_amount);
      order_code = order.order_code;
    } else {
      // ── Scenario 1: New Checkout (Create Order First) ──────────────────
      if (!dto.selected_item_ids || dto.selected_item_ids.length === 0) {
        throw new BadRequestError(
          'Must select at least 1 product (or provide order_id)',
        );
      }

      const { selectedItems, subtotal } =
        await this.cartService.getSelectedItemsWithTotals(
          customerId,
          dto.selected_item_ids,
        );

      let address: Address;
      if (dto.address_id) {
        address = await this.resolveAddress(customerId, dto.address_id);
      } else if (dto.address_line1) {
        address = await this.addressService.create(customerId, {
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
        address = await this.resolveAddress(customerId, undefined);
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
          customerId,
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

      // Phase 1: Persist Order in DB transaction
      const order = await this.prisma.$transaction(async (tx) => {
        const newOrder = await this.orderService.createOrder(
          customerId,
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
            customerId,
            newOrder.id,
            tx,
          );
        }

        return newOrder;
      });

      order_id = order.id;
      order_code = order.order_code;
    }

    // Cash on Delivery handler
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

    // Phase 2: Stripe Payment Intent
    const intent = await this.stripe.paymentIntents.create({
      amount: Math.round(totalAmount * 100),
      currency: 'gbp',
      automatic_payment_methods: { enabled: true },
      metadata: { customer_id: customerId, order_id: order_id },
    });

    // Phase 3: Persist Payment record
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

  /**
   * Resolve delivery address based on priority:
   * 1. Specified address_id
   * 2. Default address
   * 3. First address in list
   * 4. Error if no address exists
   */
  private async resolveAddress(
    customerId: string,
    addressId: string | undefined,
    tx?: Prisma.TransactionClient,
  ) {
    const addresses = await this.addressService.listCustomerAddresses(
      customerId,
      tx,
    );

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

    return addresses.find((a) => a.is_default) ?? addresses[0];
  }
}

import { Injectable, Logger } from '@nestjs/common';
import {
  Address,
  Coupon,
  customer_tier,
  inventory_action,
  order_status,
  payment_method,
  payment_status,
  Prisma,
} from '@prisma/client';
import { resolveEffectivePrice } from 'app/common/helpers/price.util';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AddressService } from 'app/module/address/address.service';
import { CartService } from 'app/module/cart/cart.service';
import { CouponService } from 'app/module/coupon/coupon.service';
import { InventoryService } from 'app/module/inventory/inventory.service';
import { ShippingService } from 'app/module/shipping-fee/shipping-fee.service';
import Stripe from 'stripe';
import { OrderNotificationService } from './../order/order-notification.service';
import { OrderService } from './../order/order.service';
import { CreatePaymentDto } from './dto/create-payment.dto';

@Injectable()
export class PaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cartService: CartService,
    private readonly couponService: CouponService,
    private readonly shippingService: ShippingService,
    private readonly addressService: AddressService,
    private readonly orderService: OrderService,
    private readonly orderNotificationService: OrderNotificationService,
    private readonly inventoryService: InventoryService,
    private readonly stripe: Stripe,
    private readonly logger: Logger,
  ) {}

  async createPaymentIntent(dto: CreatePaymentDto, customerId: string) {
    let order_id = dto.order_id;
    let order_code = '';
    let totalAmount = 0;

    await this.syncGuestCustomerProfile(customerId, dto);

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
      const {
        subtotal,
        discountAmount,
        finalShippingFee,
        totalAmount: checkoutTotalAmount,
        selectedItems,
        address,
        coupon,
      } = await this.calculateCheckoutState(dto, customerId);

      // Phase 1: Persist Order in DB transaction
      const order = await this.prisma.$transaction(async (tx) => {
        let orderAddress = address;

        // If the address is a mock one (from direct checkout input), persist it
        if (!address.id) {
          orderAddress = await this.addressService.create(
            customerId,
            {
              first_name: address.first_name,
              last_name: address.last_name,
              email: address.email || '',
              company: address.company ?? undefined,
              receiver_name: address.receiver_name || '',
              phone: address.phone,
              address_line1: address.address_line1,
              address_line2: address.address_line2 ?? undefined,
              city: address.city,
              state: address.state ?? undefined,
              country: address.country,
              postal_code: address.postal_code,
              note: address.note ?? undefined,
              is_default: false,
            },
            tx,
          );
        }

        const newOrder = await this.orderService.createOrder(
          customerId,
          orderAddress,
          selectedItems,
          coupon,
          subtotal,
          discountAmount,
          finalShippingFee,
          checkoutTotalAmount,
          dto.note,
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
      totalAmount = checkoutTotalAmount;
    }

    // Cash on Delivery handler
    if (dto.payment_method === payment_method.CASH_ON_DELIVERY) {
      const payment = await this.prisma.payment.create({
        data: {
          order_id: order_id,
          status: payment_status.PENDING,
          payment_method: payment_method.CASH_ON_DELIVERY,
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

      await this.orderNotificationService.sendOrderConfirmation(order_id);

      return { order: { id: order_id, order_code }, payment };
    }

    if (totalAmount === 0) {
      const payment = await this.prisma.$transaction(async (tx) => {
        const freePayment = await tx.payment.create({
          data: {
            order_id: order_id,
            status: payment_status.PAID,
            payment_method: payment_method.STRIPE,
            amount: new Prisma.Decimal(0),
            transaction_id: `free_${order_id}`,
            client_secret: null,
            gateway_ref: `free_${order_id}`,
            paid_at: new Date(),
            gateway_data: {
              provider: 'stripe',
              skipped_payment_intent: true,
              reason:
                'Stripe PaymentIntent does not support a zero amount charge.',
              total_amount: '0.00',
              currency: 'gbp',
            } as Prisma.InputJsonValue,
          },
        });

        await this.fulfillPaidOrder(order_id, customerId, tx);

        return freePayment;
      });

      await this.orderNotificationService.sendOrderConfirmation(order_id);

      return {
        order: { id: order_id, order_code },
        payment,
      };
    }

    // Stripe minimum charge is usually 0.30 for GBP
    if (totalAmount < 0.3) {
      throw new BadRequestError(
        'The minimum order amount for card payments is £0.30. Please add more items to your cart or use a different payment method.',
      );
    }

    // Normal Stripe Payment Intent creation
    const intent = await this.stripe.paymentIntents.create({
      amount: Math.round(totalAmount * 100),
      currency: 'gbp',
      automatic_payment_methods: { enabled: true },
      metadata: {
        customer_id: customerId,
        order_id: order_id,
        total_amount: totalAmount.toFixed(2),
      },
    });

    // Phase 3: Persist Payment record
    const payment = await this.prisma.payment.create({
      data: {
        order_id: order_id,
        status: payment_status.PENDING,
        payment_method: payment_method.STRIPE,
        amount: new Prisma.Decimal(totalAmount),
        transaction_id: intent.id,
        payment_intent_id: intent.id,
        client_secret: intent.client_secret,
        gateway_ref: intent.id,
      },
    });

    return {
      order: { id: order_id, order_code },
      payment,
    };
  }

  async refund(paymentId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      throw new NotFoundError('Payment record not found');
    }

    if (payment.status !== payment_status.PAID) {
      throw new BadRequestError('Only PAID payments can be refunded');
    }

    if (!payment.transaction_id) {
      throw new BadRequestError('No transaction ID found for this payment');
    }

    try {
      // 1. Check if it is a Stripe payment
      if (payment.transaction_id.startsWith('pi_')) {
        const refund = await this.stripe.refunds.create({
          payment_intent: payment.transaction_id,
        });
        return refund;
      }

      // 2. Handle other methods or manual refund
      throw new BadRequestError(
        'Automated refund is only supported for Stripe payments',
      );
    } catch (error) {
      this.logger.error(`Refund failed for payment ${paymentId}`, error);
      throw new BadRequestError(`Refund failed: ${error.message || error}`);
    }
  }

  async previewCheckout(dto: CreatePaymentDto, customerId: string) {
    await this.syncGuestCustomerProfile(customerId, dto);

    const {
      subtotal,
      discountAmount,
      finalShippingFee,
      totalAmount,
      coupon,
      address,
    } = await this.calculateCheckoutState(dto, customerId, false);

    return {
      subtotal,
      discountAmount,
      shippingFee: finalShippingFee,
      totalAmount,
      coupon_code: coupon?.code ?? null,
      address: {
        country: address.country,
        city: address.city,
      },
    };
  }

  private async calculateCheckoutState(
    dto: CreatePaymentDto,
    customerId: string,
    requireGuestCheckoutDetails = true,
  ) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      select: { user_id: true },
    });

    this.validateGuestCheckoutInput(
      dto,
      !customer?.user_id,
      requireGuestCheckoutDetails,
    );

    const customerTier = await this.getCustomerTier(customerId);

    if (!dto.selected_item_ids || dto.selected_item_ids.length === 0) {
      throw new BadRequestError('Must select at least 1 product');
    }

    const { selectedItems, subtotal } =
      await this.cartService.getSelectedItemsWithTotals(
        customerId,
        dto.selected_item_ids,
      );

    let address: Address;
    if (dto.address_id) {
      address = await this.resolveAddress(customerId, dto.address_id);
    } else if (this.hasDirectAddressInput(dto)) {
      // Direct checkout input is kept temporary for previews and persisted only when an order is created.
      const firstName = dto.first_name?.trim() || '';
      const lastName = dto.last_name?.trim() || '';
      const receiverName = dto.receiver_name?.trim();
      address = {
        id: '', // Temporary ID for preview
        customer_id: customerId,
        email: dto.email?.trim() || null,
        company: dto.company?.trim() || null,
        receiver_name:
          receiverName ||
          [firstName, lastName].filter(Boolean).join(' ') ||
          null,
        first_name: firstName,
        last_name: lastName,
        phone: dto.phone?.trim() || '',
        address_line1: dto.address_line1?.trim() || '',
        address_line2: dto.address_line2?.trim() || '',
        city: dto.city?.trim() || '',
        state: dto.state?.trim() || '',
        postal_code: dto.postal_code?.trim() || '',
        country: dto.country?.trim() || 'GB',
        note: dto.note?.trim() || null,
        is_default: false,
        created_at: new Date(),
        updated_at: new Date(),
      } as Address;
    } else {
      // Try to get default address
      try {
        address = await this.resolveAddress(customerId, undefined);
      } catch {
        // Mock address for shipping calculation if no address exists yet
        address = {
          id: '',
          customer_id: customerId,
          email: null,
          receiver_name: null,
          first_name: '',
          last_name: '',
          phone: '',
          address_line1: '',
          address_line2: '',
          city: '',
          state: '',
          postal_code: '',
          country: 'GB',
          note: null,
          is_default: false,
          created_at: new Date(),
          updated_at: new Date(),
        } as Address;
      }
    }

    const shippingQuote = await this.shippingService.getShippingQuote(
      address.postal_code,
      selectedItems.map((item) => ({
        quantity: item.quantity,
        product: {
          id: item.product.id,
          name: item.product.name,
          is_physical: item.product.is_physical,
          weight: item.product.weight ? Number(item.product.weight) : null,
          length: item.product.length ? Number(item.product.length) : null,
          width: item.product.width ? Number(item.product.width) : null,
          height: item.product.height ? Number(item.product.height) : null,
          parcel_type: item.product.parcel_type,
          is_liquid: item.product.is_liquid,
          is_flammable: item.product.is_flammable,
        },
        variant: item.variant
          ? {
              id: item.variant.id,
              weight: item.variant.weight ? Number(item.variant.weight) : null,
              length: item.variant.length ? Number(item.variant.length) : null,
              width: item.variant.width ? Number(item.variant.width) : null,
              height: item.variant.height ? Number(item.variant.height) : null,
            }
          : null,
      })),
    );
    const shippingFee = shippingQuote.options[0]?.total_price ?? 0;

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
            resolveEffectivePrice({
              variantPrice: item.variant?.price,
              variantWholesalePrice: item.variant?.wholesale_price,
              salePrice: item.product.sale_price,
              basePrice: item.product.base_price,
              wholesalePrice: item.product.wholesale_price,
              customerTier,
            }),
        })),
      );
      coupon = result.coupon;
      discountAmount = result.discountAmount;
      finalShippingFee = result.finalShippingFee;
    }

    const totalAmount = subtotal - discountAmount + finalShippingFee;

    return {
      subtotal,
      discountAmount,
      finalShippingFee,
      totalAmount,
      selectedItems,
      address,
      coupon,
    };
  }

  private async getCustomerTier(customerId: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      select: { user: { select: { customer_tier: true } } },
    });

    return customer?.user?.customer_tier ?? customer_tier.MEMBER;
  }

  private async syncGuestCustomerProfile(
    customerId: string,
    dto: Pick<CreatePaymentDto, 'email' | 'phone' | 'first_name' | 'last_name'>,
  ) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      select: {
        id: true,
        user_id: true,
        email: true,
        phone: true,
        username: true,
      },
    });

    if (!customer || customer.user_id) {
      return;
    }

    const nextEmail = dto.email?.trim();
    const nextPhone = dto.phone?.trim();
    const nextUsername = [dto.first_name?.trim(), dto.last_name?.trim()]
      .filter(Boolean)
      .join(' ')
      .trim();

    const hasChanges =
      (nextEmail && nextEmail !== customer.email) ||
      (nextPhone && nextPhone !== customer.phone) ||
      (nextUsername && nextUsername !== customer.username);

    if (!hasChanges) {
      return;
    }

    await this.prisma.customer.update({
      where: { id: customer.id },
      data: {
        ...(nextEmail ? { email: nextEmail } : {}),
        ...(nextPhone ? { phone: nextPhone } : {}),
        ...(nextUsername ? { username: nextUsername } : {}),
      },
    });
  }

  private validateGuestCheckoutInput(
    dto: CreatePaymentDto,
    isGuestCheckout: boolean,
    requireFullDetails: boolean,
  ) {
    if (!isGuestCheckout) {
      return;
    }

    if (!requireFullDetails) {
      return;
    }

    const requiredContactFields: Array<[string | undefined, string]> = [
      [dto.email, 'Email is required for guest checkout'],
      [dto.first_name, 'First name is required for guest checkout'],
      [dto.last_name, 'Last name is required for guest checkout'],
      [dto.phone, 'Phone is required for guest checkout'],
    ];

    for (const [value, message] of requiredContactFields) {
      if (!value?.trim()) {
        throw new BadRequestError(message);
      }
    }

    if (dto.address_id) {
      return;
    }

    const requiredAddressFields: Array<[string | undefined, string]> = [
      [dto.address_line1, 'Address line 1 is required for guest checkout'],
      [dto.city, 'City is required for guest checkout'],
      [dto.postal_code, 'Postal code is required for guest checkout'],
      [dto.country, 'Country is required for guest checkout'],
    ];

    for (const [value, message] of requiredAddressFields) {
      if (!value?.trim()) {
        throw new BadRequestError(message);
      }
    }
  }

  private hasDirectAddressInput(dto: CreatePaymentDto) {
    return [
      dto.email,
      dto.company,
      dto.first_name,
      dto.last_name,
      dto.receiver_name,
      dto.phone,
      dto.address_line1,
      dto.address_line2,
      dto.city,
      dto.state,
      dto.postal_code,
      dto.country,
    ].some((value) => value?.trim());
  }

  private async fulfillPaidOrder(
    orderId: string,
    customerId: string | undefined,
    tx: Prisma.TransactionClient,
  ) {
    await tx.order.update({
      where: { id: orderId },
      data: { status: order_status.PROCESSING },
    });

    const orderItems = await tx.orderItem.findMany({
      where: { order_id: orderId },
    });

    for (const item of orderItems) {
      const inventory = await tx.inventory.findFirst({
        where: {
          ...(item.variant_id
            ? { variant_id: item.variant_id }
            : { product_id: item.product_id }),
        },
      });

      if (inventory && inventory.is_tracking) {
        await this.inventoryService.updateStock(
          inventory.id,
          {
            action: inventory_action.EXPORT,
            quantity: item.quantity,
            note: `Automatically deducted after successful payment for order #${orderId}`,
            ref_id: orderId,
          },
          undefined,
          tx,
        );
      }
    }

    if (!customerId) {
      return;
    }

    const cart = await tx.cart.findUnique({
      where: { customer_id: customerId },
    });

    if (!cart) {
      return;
    }

    for (const item of orderItems) {
      if (item.product_id) {
        await tx.cartItem.deleteMany({
          where: {
            cart_id: cart.id,
            product_id: item.product_id,
            variant_id: item.variant_id,
          },
        });
      }
    }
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

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Prisma,
  order_status,
  payment_method,
  payment_status,
} from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { AddressService } from 'app/module/address/address.service';
import { CouponService } from 'app/module/coupon/coupon.service';
import { LoyaltyService } from 'app/module/loyalty/loyalty.service';
import { InvoiceNumberAllocatorService } from 'app/module/order/services/invoice-number-allocator.service';
import { OrderNotificationService } from 'app/module/order/services/order-notification.service';
import { OrderService } from 'app/module/order/services/order.service';
import Stripe from 'stripe';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { PaymentRepository } from '../repositories/payment.repository';
import { CheckoutStateUseCase } from './checkout-state.use-case';
import { FulfillPaidOrderUseCase } from './fulfill-paid-order.use-case';

@Injectable()
export class CreatePaymentIntentUseCase {
  private static readonly RETRY_PAYMENT_WINDOW_MS = 24 * 60 * 60 * 1000;

  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly checkoutStateUseCase: CheckoutStateUseCase,
    private readonly addressService: AddressService,
    private readonly couponService: CouponService,
    private readonly loyaltyService: LoyaltyService,
    private readonly orderService: OrderService,
    private readonly orderNotificationService: OrderNotificationService,
    private readonly fulfillPaidOrderUseCase: FulfillPaidOrderUseCase,
    private readonly stripe: Stripe,
    private readonly configService: ConfigService,
    private readonly invoiceNumberAllocator: InvoiceNumberAllocatorService,
  ) {}

  async execute(dto: CreatePaymentDto, customerId: string) {
    let orderId = dto.order_id;
    let orderCode = '';
    let totalAmount = 0;
    let loyaltyCheckoutInput:
      | {
          points: number;
          subtotal: number;
          shippingFee: number;
        }
      | undefined;

    await this.checkoutStateUseCase.syncGuestCustomerProfile(customerId, dto);

    if (this.configService.get<boolean>('PAYMENT_DISABLED', true)) {
      throw new BadRequestError(
        'Payments are currently disabled. Please contact support.',
      );
    }

    if (orderId) {
      const order = await this.paymentRepository.findOrderForRetry(
        orderId,
        customerId,
      );
      if (!order) {
        throw new NotFoundError('Order not found');
      }
      if (order.status !== order_status.PENDING) {
        throw new BadRequestError(
          'Only PENDING orders can be retried for payment',
        );
      }
      if (dto.payment_method === payment_method.CASH_ON_DELIVERY) {
        throw new BadRequestError(
          'Cash on Delivery orders cannot be retried for payment',
        );
      }
      if (
        order.payments[0]?.payment_method === payment_method.CASH_ON_DELIVERY
      ) {
        throw new BadRequestError(
          'Cash on Delivery orders do not require retry payment',
        );
      }
      const retryAnchor = order.payments[0]?.created_at ?? order.created_at;
      const retryExpiresAt =
        retryAnchor.getTime() +
        CreatePaymentIntentUseCase.RETRY_PAYMENT_WINDOW_MS;

      if (Date.now() > retryExpiresAt) {
        throw new BadRequestError(
          'Payment retry window has expired. Please place a new order or contact support.',
        );
      }
      totalAmount = Number(order.total_amount);
      orderCode = order.order_code;
    } else {
      const {
        subtotal,
        discountAmount,
        finalShippingFee,
        totalAmount: checkoutTotalAmount,
        selectedItems,
        address,
        coupon,
        loyaltyRedemption,
        vatSnapshot,
        itemTaxSnapshots,
        codAvailable,
      } = await this.checkoutStateUseCase.execute(dto, customerId);

      if (
        dto.payment_method === payment_method.CASH_ON_DELIVERY &&
        !codAvailable
      ) {
        throw new BadRequestError(
          'Cash on Delivery is not available for the selected delivery postcode. Please choose another payment method.',
        );
      }

      const order = await this.paymentRepository.transaction(async (tx) => {
        let orderAddress = address;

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
          vatSnapshot,
          itemTaxSnapshots,
          dto.note,
          tx,
          dto.out_of_stock_action,
        );

        if (coupon) {
          await this.couponService.applyCoupon(
            coupon.id,
            customerId,
            newOrder.id,
            tx,
          );
        }

        const bulkCouponIds = this.getUniqueBulkCouponIds(selectedItems).filter(
          (couponId) => couponId !== coupon?.id,
        );

        for (const couponId of bulkCouponIds) {
          await this.couponService.applyCoupon(
            couponId,
            customerId,
            newOrder.id,
            tx,
          );
        }

        return newOrder;
      });

      if (dto.loyalty_points && loyaltyRedemption) {
        loyaltyCheckoutInput = {
          points: dto.loyalty_points,
          subtotal:
            subtotal - (discountAmount - loyaltyRedemption.discount_amount),
          shippingFee: finalShippingFee,
        };
      }

      orderId = order.id;
      orderCode = order.order_code;
      totalAmount = checkoutTotalAmount;
    }

    if (dto.payment_method === payment_method.CASH_ON_DELIVERY) {
      const payment = await this.paymentRepository.transaction(async (tx) => {
        const codPayment = await this.paymentRepository.createPayment(
          {
            order_id: orderId,
            status: payment_status.PENDING,
            payment_method: payment_method.CASH_ON_DELIVERY,
            amount: new Prisma.Decimal(totalAmount),
            transaction_id: `cod_${orderId}`,
            client_secret: null,
            gateway_ref: `cod_${orderId}`,
          },
          tx,
        );

        if (loyaltyCheckoutInput) {
          await this.loyaltyService.redeemPointsForCheckout(
            customerId,
            {
              orderId,
              ...loyaltyCheckoutInput,
            },
            tx,
          );
        }

        await this.paymentRepository.deleteCartItemsByIds(
          dto.selected_item_ids ?? [],
          tx,
        );

        return codPayment;
      });

      await this.orderNotificationService.sendOrderConfirmation(orderId);
      await this.loyaltyService.awardOrderPoints(orderId);

      return { order: { id: orderId, order_code: orderCode }, payment };
    }

    if (totalAmount === 0) {
      const payment = await this.paymentRepository.transaction(async (tx) => {
        await this.invoiceNumberAllocator.lockOrderForInvoiceWithTransaction(
          orderId,
          tx,
        );
        const freePayment = await this.paymentRepository.createPayment(
          {
            order_id: orderId,
            status: payment_status.PAID,
            payment_method: payment_method.STRIPE,
            amount: new Prisma.Decimal(0),
            transaction_id: `free_${orderId}`,
            client_secret: null,
            gateway_ref: `free_${orderId}`,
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
          tx,
        );

        await this.invoiceNumberAllocator.issueForOrderWithTransaction(
          orderId,
          tx,
        );

        await this.fulfillPaidOrderUseCase.execute(orderId, customerId, tx);
        if (loyaltyCheckoutInput) {
          await this.loyaltyService.redeemPointsForCheckout(
            customerId,
            {
              orderId,
              ...loyaltyCheckoutInput,
            },
            tx,
          );
        }
        await this.paymentRepository.maybeIncrementSoldCountForCompletedOrder(
          orderId,
          tx,
        );

        return freePayment;
      });

      await this.orderNotificationService.sendOrderConfirmation(orderId);
      await this.loyaltyService.awardOrderPoints(orderId);

      return {
        order: { id: orderId, order_code: orderCode },
        payment,
      };
    }

    if (totalAmount < 0.3) {
      throw new BadRequestError(
        'The minimum order amount for card payments is £0.30. Please add more items to your cart or use a different payment method.',
      );
    }

    let intent: Stripe.PaymentIntent;
    try {
      intent = await this.stripe.paymentIntents.create({
        amount: Math.round(totalAmount * 100),
        currency: 'gbp',
        automatic_payment_methods: { enabled: true },
        metadata: {
          customer_id: customerId,
          order_id: orderId,
          total_amount: totalAmount.toFixed(2),
          ...(loyaltyCheckoutInput
            ? {
                loyalty_points: loyaltyCheckoutInput.points.toString(),
                loyalty_subtotal: loyaltyCheckoutInput.subtotal.toFixed(2),
                loyalty_shipping_fee:
                  loyaltyCheckoutInput.shippingFee.toFixed(2),
              }
            : {}),
        },
      });
    } catch (error) {
      await this.paymentRepository.transaction((tx) =>
        this.paymentRepository.cancelPendingOrderAfterPaymentInitializationFailure(
          orderId,
          'Card payment initialization failed',
          tx,
        ),
      );
      throw error;
    }

    const payment = await this.paymentRepository.createPayment({
      order_id: orderId,
      status: payment_status.PENDING,
      payment_method: payment_method.STRIPE,
      amount: new Prisma.Decimal(totalAmount),
      transaction_id: intent.id,
      payment_intent_id: intent.id,
      client_secret: intent.client_secret,
      gateway_ref: intent.id,
      gateway_data: loyaltyCheckoutInput
        ? ({
            loyalty_points: loyaltyCheckoutInput.points,
            loyalty_subtotal: loyaltyCheckoutInput.subtotal,
            loyalty_shipping_fee: loyaltyCheckoutInput.shippingFee,
          } as Prisma.InputJsonValue)
        : undefined,
    });

    return {
      order: { id: orderId, order_code: orderCode },
      payment,
    };
  }

  private getUniqueBulkCouponIds(
    selectedItems: Array<{
      applied_discount?: { coupon_id: string } | null;
    }>,
  ) {
    return [
      ...new Set(
        selectedItems
          .map((item) => item.applied_discount?.coupon_id)
          .filter((couponId): couponId is string => Boolean(couponId)),
      ),
    ];
  }
}

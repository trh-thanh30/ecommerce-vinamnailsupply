import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { order_status, payment_method, payment_status } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { stripeConfig } from 'app/config';
import { PAYMENT_LINK_REGENERATE_COOLDOWN_MS } from '@repo/shared/core';
import Stripe from 'stripe';
import { OrderAdminRepository } from '../repositories/order-admin.repository';

type PaymentLinkOrder = NonNullable<
  Awaited<ReturnType<OrderAdminRepository['findForPaymentLink']>>
>;
type PaymentLinkPayment = PaymentLinkOrder['payments'][number] & {
  payment_link_generated_at?: Date | null;
};

const CHECKOUT_SESSION_TTL_SECONDS = 30 * 60;

@Injectable()
export class CreateAdminOrderPaymentLinkUseCase {
  constructor(
    private readonly orderAdminRepository: OrderAdminRepository,
    private readonly stripe: Stripe,
    @Inject(stripeConfig.KEY)
    private readonly configStripe: ConfigType<typeof stripeConfig>,
  ) {}

  async execute(orderCode: string) {
    const order = await this.orderAdminRepository.findForPaymentLink(orderCode);

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (order.status === order_status.CANCELLED) {
      throw new BadRequestError('Cancelled orders cannot be paid');
    }

    const latestPayment = order.payments[0] as PaymentLinkPayment | undefined;

    if (
      !latestPayment ||
      latestPayment.payment_method !== payment_method.STRIPE
    ) {
      throw new BadRequestError(
        'This order is not waiting for a Stripe payment',
      );
    }

    if (latestPayment.status === payment_status.PAID) {
      throw new BadRequestError('This order is already paid');
    }

    const amountInPence = Math.round(Number(order.total_amount) * 100);

    if (amountInPence <= 0) {
      throw new BadRequestError(
        'Stripe payment links require a positive order total',
      );
    }

    const frontendUrl = this.normalizeUrl(
      this.configStripe.frontendUrl ||
        process.env.FRONTEND_URL ||
        'http://localhost:3001',
    );
    const now = new Date();

    if (this.isRegenerateCoolingDown(latestPayment, now)) {
      return this.buildPaymentLinkResponse(
        order.order_code,
        latestPayment,
        now,
      );
    }

    const orderCodeParam = encodeURIComponent(order.order_code);
    const expiresAtUnix =
      Math.floor(now.getTime() / 1000) + CHECKOUT_SESSION_TTL_SECONDS;

    await this.expirePreviousCheckoutSession(
      this.resolvePreviousCheckoutSessionId(latestPayment),
    );

    const session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: order.email || undefined,
      expires_at: expiresAtUnix,
      line_items: this.buildLineItems(order),
      metadata: {
        source: 'admin_manual_order',
        order_id: order.id,
        order_code: order.order_code,
        payment_id: latestPayment.id,
      },
      payment_intent_data: {
        metadata: {
          source: 'admin_manual_order',
          order_id: order.id,
          order_code: order.order_code,
          payment_id: latestPayment.id,
          customer_id: order.customer_id || '',
        },
      },
      success_url: `${frontendUrl}/checkout/order-success?order_code=${orderCodeParam}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/checkout/order-success?order_code=${orderCodeParam}&payment_cancelled=1`,
    });

    const expiresAt = session.expires_at
      ? new Date(session.expires_at * 1000)
      : null;

    await this.orderAdminRepository.updatePayment(latestPayment.id, {
      checkout_session_id: session.id,
      payment_link_url: session.url,
      payment_link_expires_at: expiresAt,
      payment_link_generated_at: now,
      gateway_ref: session.id,
      gateway_data: {
        provider: 'stripe',
        checkout_session_id: session.id,
        payment_link_url: session.url,
        payment_link_expires_at: expiresAt?.toISOString() ?? null,
        payment_link_generated_at: now.toISOString(),
      },
    });

    return this.buildPaymentLinkResponse(
      order.order_code,
      {
        ...latestPayment,
        checkout_session_id: session.id,
        payment_link_url: session.url,
        payment_link_expires_at: expiresAt,
        payment_link_generated_at: now,
      },
      now,
      true,
    );
  }

  private isRegenerateCoolingDown(payment: PaymentLinkPayment, now: Date) {
    if (!payment.payment_link_url || !payment.payment_link_generated_at) {
      return false;
    }

    return this.getNextGenerateAt(payment).getTime() > now.getTime();
  }

  private buildPaymentLinkResponse(
    orderCode: string,
    payment: Pick<
      PaymentLinkPayment,
      | 'checkout_session_id'
      | 'payment_link_url'
      | 'payment_link_expires_at'
      | 'payment_link_generated_at'
    >,
    now: Date,
    generatedNewLink = false,
  ) {
    const nextGenerateAt = payment.payment_link_generated_at
      ? this.getNextGenerateAt(payment)
      : null;
    const remainingSeconds = nextGenerateAt
      ? Math.max(
          0,
          Math.ceil((nextGenerateAt.getTime() - now.getTime()) / 1000),
        )
      : 0;

    return {
      order_code: orderCode,
      checkout_session_id: payment.checkout_session_id,
      payment_link_url: payment.payment_link_url,
      payment_link_expires_at: payment.payment_link_expires_at,
      payment_link_generated_at: payment.payment_link_generated_at,
      server_now: now.toISOString(),
      next_generate_at: nextGenerateAt,
      can_regenerate: remainingSeconds === 0,
      regenerate_available_in_seconds: remainingSeconds,
      generated_new_link: generatedNewLink,
    };
  }

  private getNextGenerateAt(
    payment: Pick<PaymentLinkPayment, 'payment_link_generated_at'>,
  ) {
    return new Date(
      payment.payment_link_generated_at!.getTime() +
        PAYMENT_LINK_REGENERATE_COOLDOWN_MS,
    );
  }

  private normalizeUrl(url: string) {
    return url.replace(/\/+$/, '');
  }

  private async expirePreviousCheckoutSession(
    checkoutSessionId: string | null | undefined,
  ) {
    if (!checkoutSessionId) {
      return;
    }

    const session = await this.retrieveCheckoutSession(checkoutSessionId);

    if (!session || session.status !== 'open') {
      return;
    }

    try {
      await this.stripe.checkout.sessions.expire(checkoutSessionId);
    } catch (error) {
      if (this.canIgnoreCheckoutSessionExpireError(error)) {
        return;
      }

      throw error;
    }
  }

  private resolvePreviousCheckoutSessionId(payment: PaymentLinkPayment) {
    if (payment.checkout_session_id) return payment.checkout_session_id;

    const gatewayData = payment.gateway_data;
    if (
      gatewayData &&
      typeof gatewayData === 'object' &&
      !Array.isArray(gatewayData)
    ) {
      const invalidatedSessionId = Reflect.get(
        gatewayData,
        'invalidated_checkout_session_id',
      );
      return typeof invalidatedSessionId === 'string'
        ? invalidatedSessionId
        : null;
    }

    return null;
  }

  private async retrieveCheckoutSession(checkoutSessionId: string) {
    try {
      return await this.stripe.checkout.sessions.retrieve(checkoutSessionId);
    } catch (error) {
      if (this.canIgnoreCheckoutSessionExpireError(error)) {
        return null;
      }

      throw error;
    }
  }

  private canIgnoreCheckoutSessionExpireError(error: unknown) {
    const message = error instanceof Error ? error.message.toLowerCase() : '';

    return (
      message.includes('already expired') ||
      message.includes('has a status of `expired`') ||
      message.includes('has a status of expired') ||
      message.includes('no such checkout.session')
    );
  }

  private buildLineItems(
    order: PaymentLinkOrder,
  ): Stripe.Checkout.SessionCreateParams.LineItem[] {
    const subtotalPence = this.toPence(order.subtotal);
    const discountPence = this.toPence(order.discount_amount);
    let allocatedDiscountPence = 0;

    let itemLines: Stripe.Checkout.SessionCreateParams.LineItem[] =
      order.items.map((item, index) => {
        const lineTotalPence = this.toPence(item.total_price);
        const imageUrl = this.getStripeCheckoutImageUrl(item.image_url);
        const discountShare =
          subtotalPence > 0
            ? index === order.items.length - 1
              ? discountPence - allocatedDiscountPence
              : Math.round((lineTotalPence / subtotalPence) * discountPence)
            : 0;
        allocatedDiscountPence += discountShare;

        const discountedLineTotalPence = Math.max(
          0,
          lineTotalPence - discountShare,
        );
        const descriptionParts = [
          item.sku ? `SKU: ${item.sku}` : null,
          discountShare > 0
            ? `Includes ${this.formatPounds(discountShare)} order discount`
            : null,
        ].filter(Boolean);

        return {
          quantity: 1,
          price_data: {
            currency: 'gbp',
            unit_amount: discountedLineTotalPence,
            product_data: {
              name: `${item.name} x ${item.quantity}`,
              description: descriptionParts.join(' | ') || undefined,
              images: imageUrl ? [imageUrl] : undefined,
            },
          },
        } satisfies Stripe.Checkout.SessionCreateParams.LineItem;
      });

    const shippingPence = this.toPence(order.shipping_fee);
    const maxProductLines = shippingPence > 0 ? 99 : 100;

    if (itemLines.length > maxProductLines) {
      const visibleLines = itemLines.slice(0, maxProductLines - 1);
      const additionalLines = itemLines.slice(maxProductLines - 1);
      const additionalAmountPence = additionalLines.reduce(
        (sum, line) => sum + Number(line.price_data?.unit_amount || 0),
        0,
      );

      itemLines = [
        ...visibleLines,
        {
          quantity: 1,
          price_data: {
            currency: 'gbp',
            unit_amount: additionalAmountPence,
            product_data: {
              name: `Additional items (${additionalLines.length})`,
            },
          },
        },
      ];
    }

    if (shippingPence > 0) {
      itemLines.push({
        quantity: 1,
        price_data: {
          currency: 'gbp',
          unit_amount: shippingPence,
          product_data: {
            name: 'Shipping',
          },
        },
      });
    }

    if (!itemLines.length) {
      itemLines.push({
        quantity: 1,
        price_data: {
          currency: 'gbp',
          unit_amount: this.toPence(order.total_amount),
          product_data: {
            name: `Order #${order.order_code}`,
          },
        },
      });
    }

    return itemLines;
  }

  private getStripeCheckoutImageUrl(imageUrl: string | null | undefined) {
    const trimmed = imageUrl?.trim();

    if (!trimmed) {
      return undefined;
    }

    try {
      const parsedUrl = new URL(trimmed);
      const hostname = parsedUrl.hostname.toLowerCase();
      const isLocalhost =
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname === '::1' ||
        hostname.endsWith('.localhost');

      if (parsedUrl.protocol !== 'https:' || isLocalhost) {
        return undefined;
      }

      return trimmed;
    } catch {
      return undefined;
    }
  }

  private toPence(value: unknown) {
    return Math.round(Number(value || 0) * 100);
  }

  private formatPounds(valueInPence: number) {
    return `£${(valueInPence / 100).toFixed(2)}`;
  }
}

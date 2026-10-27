import { Injectable, Logger } from '@nestjs/common';
import { order_status, payment_method, payment_status } from '@prisma/client';
import { InvoiceNumberAllocatorService } from 'app/module/order/services/invoice-number-allocator.service';
import { OrderNotificationService } from 'app/module/order/services/order-notification.service';
import Stripe from 'stripe';
import { WebhookRepository } from '../repositories/webhook.repository';
import {
  duplicateStripeGatewayData,
  DUPLICATE_PAYMENT_STATUS,
} from './webhook-payment.util';

@Injectable()
export class HandleCheckoutSessionCompletedUseCase {
  constructor(
    private readonly webhookRepository: WebhookRepository,
    private readonly logger: Logger,
    private readonly invoiceNumberAllocator: InvoiceNumberAllocatorService,
    private readonly orderNotificationService: OrderNotificationService,
  ) {}

  async execute(session: Stripe.Checkout.Session) {
    if (session.metadata?.source !== 'admin_manual_order') {
      return;
    }

    const paymentIntentId =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : session.payment_intent?.id;
    const paymentId = session.metadata.payment_id;
    const orderId = session.metadata.order_id;

    if (!orderId) {
      this.logger.error(
        `No order_id found in metadata for Checkout Session ${session.id}`,
      );
      return;
    }

    if (session.payment_status !== 'paid') {
      this.logger.warn(
        `Checkout Session ${session.id} completed without a paid payment. Skipping invoice issuance.`,
      );
      return;
    }

    const paymentReceipt = await this.webhookRepository.transaction(
      async (tx) => {
        const lockedOrder =
          await this.invoiceNumberAllocator.lockOrderForInvoiceWithTransaction(
            orderId,
            tx,
          );
        const orderWasCancelled = lockedOrder.status === order_status.CANCELLED;
        const payment =
          (paymentId
            ? await this.webhookRepository.findPaymentById(paymentId, tx)
            : null) ||
          (await this.webhookRepository.findPaymentByCheckoutSessionId(
            session.id,
            tx,
          ));

        if (!this.matchesCurrentOrderTotal(session, lockedOrder.total_amount)) {
          await this.recordDuplicatePayment(
            orderId,
            payment?.id ?? null,
            session,
            paymentIntentId,
            tx,
          );
          this.logger.warn(
            `Checkout Session ${session.id} amount no longer matches edited order ${orderId}. Recorded as duplicate.`,
          );
          return;
        }

        if (payment?.status === payment_status.PAID) {
          if (!orderWasCancelled) {
            await this.invoiceNumberAllocator.issueForOrderWithTransaction(
              orderId,
              tx,
            );
          }
          if (paymentIntentId && payment.transaction_id !== paymentIntentId) {
            await this.recordDuplicatePayment(
              orderId,
              payment.id,
              session,
              paymentIntentId,
              tx,
            );
          }

          return;
        }

        if (payment && payment.checkout_session_id !== session.id) {
          await this.recordDuplicatePayment(
            orderId,
            payment.id,
            session,
            paymentIntentId,
            tx,
          );
          return;
        }

        const paidPayment =
          await this.webhookRepository.findPaidPaymentForOrder(orderId, tx);

        if (
          paidPayment &&
          (!payment || paidPayment.id !== payment.id) &&
          (!paymentIntentId || paidPayment.transaction_id !== paymentIntentId)
        ) {
          if (!orderWasCancelled) {
            await this.invoiceNumberAllocator.issueForOrderWithTransaction(
              orderId,
              tx,
            );
          }
          await this.recordDuplicatePayment(
            orderId,
            paidPayment.id,
            session,
            paymentIntentId,
            tx,
          );
          return;
        }

        const paymentData = this.buildPaidPaymentData(session, paymentIntentId);

        if (payment) {
          await this.webhookRepository.updatePayment(
            payment.id,
            paymentData,
            tx,
          );
          if (!orderWasCancelled) {
            await this.invoiceNumberAllocator.issueForOrderWithTransaction(
              orderId,
              tx,
            );
            return { orderId, checkoutSessionId: session.id };
          }
          return;
        }

        if (!paymentIntentId) {
          this.logger.error(
            `No payment_intent found for Checkout Session ${session.id}`,
          );
          return;
        }

        await this.webhookRepository.upsertPaymentByTransaction(
          paymentIntentId,
          {
            order_id: orderId,
            ...paymentData,
            transaction_id: paymentIntentId,
          },
          paymentData,
          tx,
        );
        if (!orderWasCancelled) {
          await this.invoiceNumberAllocator.issueForOrderWithTransaction(
            orderId,
            tx,
          );
          return { orderId, checkoutSessionId: session.id };
        }
      },
    );

    if (paymentReceipt) {
      await this.orderNotificationService.sendAdminOrderPaymentReceived(
        paymentReceipt.orderId,
        paymentReceipt.checkoutSessionId,
      );
    }
  }

  private async recordDuplicatePayment(
    orderId: string,
    duplicateOfPaymentId: string | null,
    session: Stripe.Checkout.Session,
    paymentIntentId: string | undefined,
    tx: Parameters<WebhookRepository['updatePayment']>[2],
  ) {
    if (!paymentIntentId) {
      this.logger.error(
        `No payment_intent found for duplicate Checkout Session ${session.id}`,
      );
      return;
    }

    const paymentData = this.buildDuplicatePaymentData(
      session,
      paymentIntentId,
      duplicateOfPaymentId,
    );

    await this.webhookRepository.upsertPaymentByTransaction(
      paymentIntentId,
      {
        order_id: orderId,
        ...paymentData,
      },
      paymentData,
      tx,
    );
  }

  private buildPaidPaymentData(
    session: Stripe.Checkout.Session,
    paymentIntentId: string | undefined,
  ) {
    return {
      status: payment_status.PAID,
      payment_method: payment_method.STRIPE,
      amount: this.resolveCheckoutSessionAmount(session),
      payment_intent_id: paymentIntentId,
      transaction_id: paymentIntentId,
      checkout_session_id: session.id,
      payment_link_url: session.url,
      payment_link_expires_at: this.resolveCheckoutSessionExpiresAt(session),
      gateway_ref: paymentIntentId || session.id,
      gateway_data: {
        provider: 'stripe',
        checkout_session_id: session.id,
        payment_intent_id: paymentIntentId ?? null,
        payment_status: session.payment_status,
        status: session.status,
      },
      paid_at: new Date(),
    };
  }

  private buildDuplicatePaymentData(
    session: Stripe.Checkout.Session,
    paymentIntentId: string,
    duplicateOfPaymentId: string | null,
  ) {
    return {
      status: DUPLICATE_PAYMENT_STATUS,
      payment_method: payment_method.STRIPE,
      amount: this.resolveCheckoutSessionAmount(session),
      payment_intent_id: paymentIntentId,
      transaction_id: paymentIntentId,
      checkout_session_id: session.id,
      payment_link_url: session.url,
      payment_link_expires_at: this.resolveCheckoutSessionExpiresAt(session),
      gateway_ref: paymentIntentId,
      gateway_data: duplicateStripeGatewayData(
        {
          checkout_session_id: session.id,
          payment_intent_id: paymentIntentId,
          payment_status: session.payment_status,
          status: session.status,
        },
        duplicateOfPaymentId,
      ),
      paid_at: new Date(),
    };
  }

  private resolveCheckoutSessionAmount(session: Stripe.Checkout.Session) {
    return Number(session.amount_total ?? 0) / 100;
  }

  private matchesCurrentOrderTotal(
    session: Stripe.Checkout.Session,
    orderTotal: unknown,
  ) {
    const sessionAmount = Number(session.amount_total ?? 0);
    const currentOrderAmount = Math.round(Number(orderTotal || 0) * 100);
    return sessionAmount === currentOrderAmount;
  }

  private resolveCheckoutSessionExpiresAt(session: Stripe.Checkout.Session) {
    return session.expires_at ? new Date(session.expires_at * 1000) : null;
  }
}

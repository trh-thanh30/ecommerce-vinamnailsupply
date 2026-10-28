import { Injectable } from '@nestjs/common';
import { payment_status, Prisma } from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import { OrderAdminRepository } from '../repositories/order-admin.repository';

type PaymentForReconciliation = {
  id: string;
  status: payment_status;
  amount: unknown;
  group_ref: string | null;
  checkout_session_id: string | null;
  gateway_data: unknown;
};

type OrderForPaymentReconciliation = {
  total_amount: unknown;
  payments: PaymentForReconciliation[];
};

export type AdminOrderPaymentReconciliationResult = {
  previousOrderTotal: number;
  nextOrderTotal: number;
  paidAmount: number;
  previousAllocatedAmount: number;
  nextAllocatedAmount: number;
  balanceBefore: number;
  balanceAfter: number;
  pendingPaymentUpdated: boolean;
  paymentLinkInvalidated: boolean;
};

@Injectable()
export class AdminOrderPaymentReconciliationService {
  constructor(private readonly orderAdminRepository: OrderAdminRepository) {}

  async reconcile(
    order: OrderForPaymentReconciliation,
    nextOrderTotal: number,
    tx: Prisma.TransactionClient,
  ): Promise<AdminOrderPaymentReconciliationResult> {
    const activePayments = this.resolveActivePayments(order.payments);
    const previousOrderTotal = this.toMoney(order.total_amount);
    const normalizedNextTotal = this.toMoney(nextOrderTotal);
    const previousAllocatedAmount = this.sumAmounts(activePayments);
    const paidAmount = this.sumAmounts(
      activePayments.filter((payment) => this.isPaid(payment.status)),
    );

    let nextAllocatedAmount = previousAllocatedAmount;
    let pendingPaymentUpdated = false;
    let paymentLinkInvalidated = false;

    const pendingPayments = activePayments.filter(
      (payment) => payment.status === payment_status.PENDING,
    );

    if (pendingPayments.length > 0) {
      if (activePayments.length !== 1 || pendingPayments.length !== 1) {
        throw new BadRequestError(
          'Mixed payment allocations must be reconciled manually before changing the order total.',
          'ORDER_EDIT_PAYMENT_ALLOCATION_REQUIRED',
        );
      }

      const pendingPayment = pendingPayments[0];
      paymentLinkInvalidated = Boolean(pendingPayment.checkout_session_id);
      await this.orderAdminRepository.updatePayment(
        pendingPayment.id,
        {
          amount: new Prisma.Decimal(normalizedNextTotal),
          ...(paymentLinkInvalidated
            ? {
                checkout_session_id: null,
                payment_link_url: null,
                payment_link_expires_at: null,
                payment_link_generated_at: null,
                client_secret: null,
                gateway_ref: null,
                gateway_data: this.buildInvalidatedGatewayData(pendingPayment),
              }
            : {}),
        },
        tx,
      );
      nextAllocatedAmount = normalizedNextTotal;
      pendingPaymentUpdated = true;
    }

    return {
      previousOrderTotal,
      nextOrderTotal: normalizedNextTotal,
      paidAmount,
      previousAllocatedAmount,
      nextAllocatedAmount,
      balanceBefore: this.toMoney(previousOrderTotal - paidAmount),
      balanceAfter: this.toMoney(normalizedNextTotal - paidAmount),
      pendingPaymentUpdated,
      paymentLinkInvalidated,
    };
  }

  private resolveActivePayments(payments: PaymentForReconciliation[]) {
    const eligible = payments.filter(
      (payment) => payment.status !== payment_status.DUPLICATE,
    );
    const latest = eligible[0];
    if (!latest) return [];

    return latest.group_ref
      ? eligible.filter((payment) => payment.group_ref === latest.group_ref)
      : [latest];
  }

  private isPaid(status: payment_status) {
    return (
      status === payment_status.PAID ||
      status === payment_status.PARTIALLY_REFUNDED
    );
  }

  private sumAmounts(payments: PaymentForReconciliation[]) {
    return this.toMoney(
      payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
    );
  }

  private toMoney(value: unknown) {
    const amount = Number(value || 0);
    return Math.round(amount * 100) / 100;
  }

  private buildInvalidatedGatewayData(payment: PaymentForReconciliation) {
    const current =
      payment.gateway_data &&
      typeof payment.gateway_data === 'object' &&
      !Array.isArray(payment.gateway_data)
        ? payment.gateway_data
        : {};

    return {
      ...current,
      invalidated_checkout_session_id: payment.checkout_session_id,
      invalidated_reason: 'ORDER_EDIT_TOTAL_CHANGED',
    } satisfies Prisma.InputJsonObject;
  }
}

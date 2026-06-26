import type { PaymentMethod, PaymentStatus } from '../types/order';

export type PaymentSummaryStatus = PaymentStatus | 'PARTIALLY_PAID';
export type PaymentSummaryMethod = PaymentMethod | 'MIXED' | null;

export interface PaymentSummaryInput {
  payment_method: PaymentMethod;
  status: PaymentStatus;
  amount: unknown;
  group_ref?: string | null;
}

export interface PaymentAllocationSummary {
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
}

export interface PaymentSummary {
  allocations: PaymentAllocationSummary[];
  method: PaymentSummaryMethod;
  status: PaymentSummaryStatus;
  isMixed: boolean;
  allocatedAmount: number;
  paidAmount: number;
  remainingAmount: number;
}

function toPence(value: unknown) {
  const amount = Number(value ?? 0);
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
}

function fromPence(value: number) {
  return value / 100;
}

export function summarizePayments(
  payments: PaymentSummaryInput[],
  orderTotal: unknown,
): PaymentSummary {
  const summaryPayments = payments.filter((payment) => payment.status !== 'DUPLICATE');
  const latestPayment = summaryPayments[0];
  const activePayments = latestPayment?.group_ref
    ? summaryPayments.filter((payment) => payment.group_ref === latestPayment.group_ref)
    : latestPayment
      ? [latestPayment]
      : [];
  const allocations = activePayments.map((payment) => ({
    method: payment.payment_method,
    status: payment.status,
    amount: fromPence(Math.max(0, toPence(payment.amount))),
  }));
  const allocatedPence = allocations.reduce((sum, payment) => sum + toPence(payment.amount), 0);
  const paidPence = allocations.reduce(
    (sum, payment) =>
      payment.status === 'PAID' || payment.status === 'PARTIALLY_REFUNDED'
        ? sum + toPence(payment.amount)
        : sum,
    0,
  );
  const totalPence = Math.max(0, toPence(orderTotal));
  const isMixed = allocations.length > 1;
  const uniqueMethods = new Set(allocations.map((payment) => payment.method));
  const method: PaymentSummaryMethod =
    allocations.length === 0
      ? null
      : isMixed || uniqueMethods.size > 1
        ? 'MIXED'
        : allocations[0]!.method;

  let status: PaymentSummaryStatus = 'PENDING';

  if (allocations.length > 0 && allocations.every((payment) => payment.status === 'REFUNDED')) {
    status = 'REFUNDED';
  } else if (
    allocations.some(
      (payment) => payment.status === 'PARTIALLY_REFUNDED' || payment.status === 'REFUNDED',
    )
  ) {
    status = 'PARTIALLY_REFUNDED';
  } else if (totalPence > 0 && paidPence >= totalPence) {
    status = 'PAID';
  } else if (paidPence > 0) {
    status = 'PARTIALLY_PAID';
  } else if (
    allocations.length > 0 &&
    allocations.every((payment) => payment.status === 'FAILED')
  ) {
    status = 'FAILED';
  }

  return {
    allocations,
    method,
    status,
    isMixed,
    allocatedAmount: fromPence(allocatedPence),
    paidAmount: fromPence(paidPence),
    remainingAmount: fromPence(Math.max(0, totalPence - paidPence)),
  };
}

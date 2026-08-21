import {
  summarizePayments,
  type PaymentSummaryInput,
  type PaymentSummaryStatus,
} from '@repo/shared/core';
import {
  ORDER_CODE_PREFIX,
  resolveOrderCodePrefix,
  type OrderCodePrefix,
} from '../utils/order-code-prefix';

export const INVOICE_AUDIT_VERSION = 2;

export type InvoiceAuditOrder = {
  id: string;
  order_code: string;
  invoice_number: string | null;
  invoice_issued_at: Date | null;
  status: string;
  refund_status: string;
  total_amount: unknown;
  created_at: Date;
  payments: PaymentSummaryInput[];
};

export type InvoiceAuditSequence = {
  key: string;
  prefix: string;
  current_value: bigint;
  padding: number;
};

type AuditOrderReference = {
  orderId: string;
  orderCode: string;
  invoiceNumber: string | null;
};

type LifecycleGroup =
  | 'paid'
  | 'partiallyRefunded'
  | 'refunded'
  | 'failed'
  | 'cancelledWithoutRefund'
  | 'cancelledWithRefund'
  | 'other';

export type InvoiceProductionAuditReport = {
  auditVersion: number;
  mode: 'DRY_RUN';
  generatedAt: string;
  summary: {
    totalOrders: number;
    issuedInvoices: number;
    unissuedOrders: number;
    lifecycleGroups: Record<LifecycleGroup, number>;
  };
  sequences: Array<{
    configured: boolean;
    expectedPrefix: OrderCodePrefix;
    key: string | null;
    prefix: string | null;
    padding: number | null;
    currentValue: string | null;
    maximumObservedValue: string | null;
    recommendedCurrentValue: string | null;
    nextInvoiceNumber: string | null;
    counterIsSafe: boolean;
  }>;
  dataQuality: {
    duplicateInvoiceNumbers: Array<{
      invoiceNumber: string;
      count: number;
      orderCodes: string[];
    }>;
    invalidInvoiceNumbers: AuditOrderReference[];
    mismatchedInvoicePrefixes: AuditOrderReference[];
    unparseableForDefaultSequence: AuditOrderReference[];
    invoiceWithoutIssuedAt: AuditOrderReference[];
    issuedAtWithoutInvoice: AuditOrderReference[];
    paidWithoutInvoice: AuditOrderReference[];
    failedWithInvoice: AuditOrderReference[];
  };
  cleanupCandidates: Array<
    AuditOrderReference & {
      lifecycleGroup: 'failed' | 'cancelledWithoutRefund';
      automaticCleanupAllowed: false;
      reason: string;
    }
  >;
  readiness: {
    safeToDeploy: boolean;
    blockers: string[];
    warnings: string[];
  };
  notes: string[];
};

const APP_INVOICE_NUMBER_PATTERN = /^[A-Z0-9][A-Z0-9/_-]*$/;

export function buildInvoiceProductionAudit(
  orders: InvoiceAuditOrder[],
  sequences: InvoiceAuditSequence[],
  generatedAt = new Date(),
): InvoiceProductionAuditReport {
  const lifecycleGroups: Record<LifecycleGroup, number> = {
    paid: 0,
    partiallyRefunded: 0,
    refunded: 0,
    failed: 0,
    cancelledWithoutRefund: 0,
    cancelledWithRefund: 0,
    other: 0,
  };
  const invoiceOrders = orders.filter((order) =>
    Boolean(order.invoice_number?.trim()),
  );
  const invoiceGroups = new Map<string, InvoiceAuditOrder[]>();
  const invalidInvoiceNumbers: AuditOrderReference[] = [];
  const mismatchedInvoicePrefixes: AuditOrderReference[] = [];
  const unparseableForDefaultSequence: AuditOrderReference[] = [];
  const invoiceWithoutIssuedAt: AuditOrderReference[] = [];
  const issuedAtWithoutInvoice: AuditOrderReference[] = [];
  const paidWithoutInvoice: AuditOrderReference[] = [];
  const failedWithInvoice: AuditOrderReference[] = [];
  const cleanupCandidates: InvoiceProductionAuditReport['cleanupCandidates'] =
    [];
  const sequenceByKey = new Map(
    sequences.map((sequence) => [sequence.key, sequence]),
  );
  const maximumObservedByPrefix = new Map<OrderCodePrefix, bigint>();

  for (const order of orders) {
    const invoiceNumber = order.invoice_number?.trim() || null;
    const paymentStatus = summarizePayments(
      order.payments,
      order.total_amount,
    ).status;
    const lifecycleGroup = classifyLifecycle(order, paymentStatus);
    const reference = toReference(order, invoiceNumber);
    lifecycleGroups[lifecycleGroup] += 1;

    if (invoiceNumber) {
      const normalizedInvoiceNumber = invoiceNumber.toUpperCase();
      const group = invoiceGroups.get(normalizedInvoiceNumber) ?? [];
      group.push(order);
      invoiceGroups.set(normalizedInvoiceNumber, group);

      if (!APP_INVOICE_NUMBER_PATTERN.test(invoiceNumber)) {
        invalidInvoiceNumbers.push(reference);
      }

      const expectedPrefix = resolveOrderCodePrefix(order.order_code);
      const invoicePrefix = resolveOrderCodePrefix(invoiceNumber);
      const sequencePattern = invoicePrefix
        ? new RegExp(`^${escapeRegex(invoicePrefix)}(\\d+)$`)
        : null;
      const match = sequencePattern?.exec(invoiceNumber);

      if (
        expectedPrefix &&
        !invoiceNumber.toUpperCase().startsWith(expectedPrefix)
      ) {
        mismatchedInvoicePrefixes.push(reference);
      }

      if (!match) {
        unparseableForDefaultSequence.push(reference);
      } else if (invoicePrefix) {
        const observedValue = BigInt(match[1]);
        const maximumObservedValue = maximumObservedByPrefix.get(invoicePrefix);
        if (!maximumObservedValue || observedValue > maximumObservedValue) {
          maximumObservedByPrefix.set(invoicePrefix, observedValue);
        }
      }

      if (!order.invoice_issued_at) {
        invoiceWithoutIssuedAt.push(reference);
      }

      if (paymentStatus === 'FAILED') {
        failedWithInvoice.push(reference);
      }

      if (
        lifecycleGroup === 'failed' ||
        lifecycleGroup === 'cancelledWithoutRefund'
      ) {
        cleanupCandidates.push({
          ...reference,
          lifecycleGroup,
          automaticCleanupAllowed: false,
          reason:
            'Review only: the database has no durable evidence proving this invoice was never sent, downloaded, or otherwise issued.',
        });
      }
    } else {
      if (order.invoice_issued_at) {
        issuedAtWithoutInvoice.push(reference);
      }

      if (requiresInvoice(order, paymentStatus)) {
        paidWithoutInvoice.push(reference);
      }
    }
  }

  const duplicateInvoiceNumbers = [...invoiceGroups.entries()]
    .filter(([, duplicateOrders]) => duplicateOrders.length > 1)
    .map(([invoiceNumber, duplicateOrders]) => ({
      invoiceNumber,
      count: duplicateOrders.length,
      orderCodes: duplicateOrders.map((order) => order.order_code),
    }));
  const sequenceReports = Object.values(ORDER_CODE_PREFIX).map(
    (expectedPrefix) => {
      const sequence = sequenceByKey.get(expectedPrefix);
      const configured = sequence?.prefix === expectedPrefix;
      const maximumObservedValue =
        maximumObservedByPrefix.get(expectedPrefix) ?? null;
      const recommendedCurrentValue = maxBigInt(
        configured ? sequence.current_value : null,
        maximumObservedValue,
      );
      const counterIsSafe = Boolean(
        configured &&
        (maximumObservedValue === null ||
          sequence.current_value >= maximumObservedValue),
      );

      return {
        configured,
        expectedPrefix,
        key: sequence?.key ?? null,
        prefix: sequence?.prefix ?? null,
        padding: sequence?.padding ?? null,
        currentValue: sequence?.current_value.toString() ?? null,
        maximumObservedValue: maximumObservedValue?.toString() ?? null,
        recommendedCurrentValue: recommendedCurrentValue?.toString() ?? null,
        nextInvoiceNumber:
          configured && recommendedCurrentValue !== null
            ? formatInvoiceNumber(
                expectedPrefix,
                recommendedCurrentValue + 1n,
                sequence.padding,
              )
            : null,
        counterIsSafe,
      };
    },
  );
  const missingSequencePrefixes = sequenceReports
    .filter((sequence) => sequence.key === null)
    .map((sequence) => sequence.expectedPrefix);
  const misconfiguredSequencePrefixes = sequenceReports
    .filter((sequence) => sequence.key !== null && !sequence.configured)
    .map((sequence) => sequence.expectedPrefix);
  const unsafeSequencePrefixes = sequenceReports
    .filter((sequence) => sequence.configured && !sequence.counterIsSafe)
    .map((sequence) => sequence.expectedPrefix);
  const blockers = [
    ...missingSequencePrefixes.map(
      (prefix) => `Invoice sequence ${prefix} is not configured.`,
    ),
    ...misconfiguredSequencePrefixes.map(
      (prefix) => `Invoice sequence ${prefix} is not configured correctly.`,
    ),
    duplicateInvoiceNumbers.length > 0 &&
      `${duplicateInvoiceNumbers.length} duplicate invoice number group(s) found.`,
    invalidInvoiceNumbers.length > 0 &&
      `${invalidInvoiceNumbers.length} invoice number(s) violate the supported format.`,
    issuedAtWithoutInvoice.length > 0 &&
      `${issuedAtWithoutInvoice.length} order(s) have invoice_issued_at without an invoice number.`,
    paidWithoutInvoice.length > 0 &&
      `${paidWithoutInvoice.length} paid/refunded order(s) do not have an invoice number.`,
    ...unsafeSequencePrefixes.map(
      (prefix) =>
        `The ${prefix} invoice counter is behind an existing invoice number.`,
    ),
  ].filter((message): message is string => Boolean(message));
  const warnings = [
    invoiceWithoutIssuedAt.length > 0 &&
      `${invoiceWithoutIssuedAt.length} historical invoice(s) have no invoice_issued_at timestamp.`,
    mismatchedInvoicePrefixes.length > 0 &&
      `${mismatchedInvoicePrefixes.length} legacy invoice number(s) do not match their order prefix.`,
    unparseableForDefaultSequence.length > 0 &&
      `${unparseableForDefaultSequence.length} invoice number(s) do not belong to their configured sequence.`,
    failedWithInvoice.length > 0 &&
      `${failedWithInvoice.length} failed order(s) already have an invoice number and require review.`,
    cleanupCandidates.length > 0 &&
      `${cleanupCandidates.length} failed/cancelled legacy invoice(s) are review-only cleanup candidates.`,
  ].filter((message): message is string => Boolean(message));

  return {
    auditVersion: INVOICE_AUDIT_VERSION,
    mode: 'DRY_RUN',
    generatedAt: generatedAt.toISOString(),
    summary: {
      totalOrders: orders.length,
      issuedInvoices: invoiceOrders.length,
      unissuedOrders: orders.length - invoiceOrders.length,
      lifecycleGroups,
    },
    sequences: sequenceReports,
    dataQuality: {
      duplicateInvoiceNumbers,
      invalidInvoiceNumbers,
      mismatchedInvoicePrefixes,
      unparseableForDefaultSequence,
      invoiceWithoutIssuedAt,
      issuedAtWithoutInvoice,
      paidWithoutInvoice,
      failedWithInvoice,
    },
    cleanupCandidates,
    readiness: {
      safeToDeploy: blockers.length === 0,
      blockers,
      warnings,
    },
    notes: [
      'This report is read-only and never changes invoice data or invoice counters.',
      'Legacy invoice numbers are preserved, including failed and cancelled orders.',
      'Cleanup candidates must not be changed without external evidence and explicit approval.',
    ],
  };
}

function classifyLifecycle(
  order: InvoiceAuditOrder,
  paymentStatus: PaymentSummaryStatus,
): LifecycleGroup {
  const hasRefund =
    order.refund_status !== 'NONE' ||
    paymentStatus === 'PARTIALLY_REFUNDED' ||
    paymentStatus === 'REFUNDED';

  if (order.status === 'CANCELLED') {
    return hasRefund ? 'cancelledWithRefund' : 'cancelledWithoutRefund';
  }

  if (
    order.refund_status === 'REFUNDED' ||
    order.status === 'REFUNDED' ||
    paymentStatus === 'REFUNDED'
  ) {
    return 'refunded';
  }
  if (
    order.refund_status === 'PARTIALLY_REFUNDED' ||
    order.status === 'PARTIALLY_REFUNDED' ||
    paymentStatus === 'PARTIALLY_REFUNDED'
  ) {
    return 'partiallyRefunded';
  }
  if (paymentStatus === 'FAILED') return 'failed';
  if (paymentStatus === 'PAID') return 'paid';
  return 'other';
}

function isPaidLifecycle(paymentStatus: PaymentSummaryStatus) {
  return (
    paymentStatus === 'PAID' ||
    paymentStatus === 'PARTIALLY_REFUNDED' ||
    paymentStatus === 'REFUNDED'
  );
}

function requiresInvoice(
  order: InvoiceAuditOrder,
  paymentStatus: PaymentSummaryStatus,
) {
  return (
    isPaidLifecycle(paymentStatus) ||
    order.refund_status !== 'NONE' ||
    order.status === 'PARTIALLY_REFUNDED' ||
    order.status === 'REFUNDED'
  );
}

function toReference(
  order: InvoiceAuditOrder,
  invoiceNumber: string | null,
): AuditOrderReference {
  return {
    orderId: order.id,
    orderCode: order.order_code,
    invoiceNumber,
  };
}

function maxBigInt(left: bigint | null, right: bigint | null) {
  if (left === null) return right;
  if (right === null) return left;
  return left > right ? left : right;
}

function formatInvoiceNumber(prefix: string, value: bigint, padding: number) {
  return `${prefix}${value.toString().padStart(padding, '0')}`;
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

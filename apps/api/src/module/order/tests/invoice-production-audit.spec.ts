import type { PaymentSummaryInput } from '@repo/shared/core';
import {
  buildInvoiceProductionAudit,
  type InvoiceAuditOrder,
} from '../audits/invoice-production-audit';

const generatedAt = new Date('2026-08-19T00:00:00.000Z');

function buildOrder(
  overrides: Partial<InvoiceAuditOrder> = {},
): InvoiceAuditOrder {
  return {
    id: 'order-id',
    order_code: 'ORD000001',
    invoice_number: null,
    invoice_issued_at: null,
    status: 'PENDING',
    refund_status: 'NONE',
    total_amount: 100,
    created_at: generatedAt,
    payments: [buildPayment('PENDING')],
    ...overrides,
  };
}

function buildPayment(
  status: PaymentSummaryInput['status'],
): PaymentSummaryInput {
  return {
    payment_method: 'STRIPE',
    status,
    amount: 100,
    group_ref: null,
  };
}

describe('buildInvoiceProductionAudit', () => {
  it('reports lifecycle groups, legacy review candidates and a safe next number', () => {
    const report = buildInvoiceProductionAudit(
      [
        buildOrder({
          id: 'paid-id',
          order_code: 'ORD000010',
          invoice_number: 'INV000010',
          invoice_issued_at: generatedAt,
          payments: [buildPayment('PAID')],
        }),
        buildOrder({
          id: 'failed-id',
          order_code: 'ORD000011',
          invoice_number: 'ORD000011',
          payments: [buildPayment('FAILED')],
        }),
        buildOrder({
          id: 'cancelled-refund-id',
          order_code: 'ORD000012',
          invoice_number: 'INV000012',
          invoice_issued_at: generatedAt,
          status: 'CANCELLED',
          refund_status: 'REFUNDED',
          payments: [buildPayment('REFUNDED')],
        }),
        buildOrder({ id: 'pending-id', order_code: 'ORD000013' }),
      ],
      {
        key: 'default',
        prefix: 'INV',
        current_value: 12n,
        padding: 6,
      },
      generatedAt,
    );

    expect(report.mode).toBe('DRY_RUN');
    expect(report.summary).toEqual({
      totalOrders: 4,
      issuedInvoices: 3,
      unissuedOrders: 1,
      lifecycleGroups: {
        paid: 1,
        partiallyRefunded: 0,
        refunded: 0,
        failed: 1,
        cancelledWithoutRefund: 0,
        cancelledWithRefund: 1,
        other: 1,
      },
    });
    expect(report.sequence).toEqual(
      expect.objectContaining({
        currentValue: '12',
        maximumObservedValue: '12',
        recommendedCurrentValue: '12',
        nextInvoiceNumber: 'INV000013',
        counterIsSafe: true,
      }),
    );
    expect(report.cleanupCandidates).toEqual([
      expect.objectContaining({
        orderCode: 'ORD000011',
        lifecycleGroup: 'failed',
        automaticCleanupAllowed: false,
      }),
    ]);
  });

  it('marks unsafe data and a counter behind existing invoices as blockers', () => {
    const report = buildInvoiceProductionAudit(
      [
        buildOrder({
          id: 'first-id',
          order_code: 'ORD000020',
          invoice_number: 'INV000020',
          invoice_issued_at: generatedAt,
          payments: [buildPayment('PAID')],
        }),
        buildOrder({
          id: 'duplicate-id',
          order_code: 'ORD000021',
          invoice_number: 'INV000020',
          invoice_issued_at: generatedAt,
        }),
        buildOrder({
          id: 'invalid-id',
          order_code: 'ORD000022',
          invoice_number: 'bad invoice!',
        }),
        buildOrder({
          id: 'timestamp-only-id',
          order_code: 'ORD000023',
          invoice_issued_at: generatedAt,
        }),
        buildOrder({
          id: 'paid-without-id',
          order_code: 'ORD000024',
          payments: [buildPayment('PAID')],
        }),
        buildOrder({
          id: 'refunded-without-id',
          order_code: 'ORD000025',
          status: 'REFUNDED',
          refund_status: 'REFUNDED',
          payments: [],
        }),
      ],
      {
        key: 'default',
        prefix: 'INV',
        current_value: 10n,
        padding: 6,
      },
      generatedAt,
    );

    expect(report.readiness.safeToDeploy).toBe(false);
    expect(report.dataQuality.duplicateInvoiceNumbers).toHaveLength(1);
    expect(report.dataQuality.invalidInvoiceNumbers).toHaveLength(1);
    expect(report.dataQuality.issuedAtWithoutInvoice).toHaveLength(1);
    expect(report.dataQuality.paidWithoutInvoice).toHaveLength(2);
    expect(report.sequence.counterIsSafe).toBe(false);
    expect(report.sequence.recommendedCurrentValue).toBe('20');
    expect(report.sequence.nextInvoiceNumber).toBe('INV000021');
    expect(report.readiness.blockers).toEqual(
      expect.arrayContaining([
        expect.stringContaining('duplicate'),
        expect.stringContaining('supported format'),
        expect.stringContaining('invoice_issued_at'),
        expect.stringContaining('paid/refunded'),
        expect.stringContaining('counter is behind'),
      ]),
    );
  });

  it('blocks rollout when the default sequence is missing', () => {
    const report = buildInvoiceProductionAudit(
      [buildOrder()],
      null,
      generatedAt,
    );

    expect(report.sequence.configured).toBe(false);
    expect(report.sequence.nextInvoiceNumber).toBeNull();
    expect(report.readiness.safeToDeploy).toBe(false);
    expect(report.readiness.blockers).toContain(
      'Default invoice sequence is not configured.',
    );
  });
});

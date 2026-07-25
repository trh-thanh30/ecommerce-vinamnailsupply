import { summarizePayments } from '@repo/shared/core';

describe('summarizePayments', () => {
  it('summarizes a fully paid mixed payment using penny-safe totals', () => {
    expect(
      summarizePayments(
        [
          {
            payment_method: 'CASH',
            status: 'PAID',
            amount: '20.10',
            group_ref: 'mixed-1',
          },
          {
            payment_method: 'CARD',
            status: 'PAID',
            amount: '50.20',
            group_ref: 'mixed-1',
          },
          {
            payment_method: 'BANK_TRANSFER',
            status: 'PAID',
            amount: '29.70',
            group_ref: 'mixed-1',
          },
        ],
        '100.00',
      ),
    ).toMatchObject({
      method: 'MIXED',
      status: 'PAID',
      isMixed: true,
      allocatedAmount: 100,
      paidAmount: 100,
      remainingAmount: 0,
    });
  });

  it('reports a partial payment without rounding drift', () => {
    expect(
      summarizePayments(
        [{ payment_method: 'CASH', status: 'PAID', amount: 33.33 }],
        100,
      ),
    ).toMatchObject({
      method: 'CASH',
      status: 'PARTIALLY_PAID',
      paidAmount: 33.33,
      remainingAmount: 66.67,
    });
  });

  it('keeps cash on delivery pending', () => {
    expect(
      summarizePayments(
        [
          {
            payment_method: 'CASH_ON_DELIVERY',
            status: 'PENDING',
            amount: 75,
          },
        ],
        75,
      ),
    ).toMatchObject({
      method: 'CASH_ON_DELIVERY',
      status: 'PENDING',
      allocatedAmount: 75,
      paidAmount: 0,
      remainingAmount: 75,
    });
  });

  it('does not combine legacy payment attempts without a group reference', () => {
    expect(
      summarizePayments(
        [
          { payment_method: 'CARD', status: 'PAID', amount: 100 },
          { payment_method: 'CARD', status: 'FAILED', amount: 100 },
        ],
        100,
      ),
    ).toMatchObject({
      method: 'CARD',
      isMixed: false,
      allocatedAmount: 100,
      status: 'PAID',
    });
  });

  it('ignores duplicate overpayments when summarizing the order payment state', () => {
    expect(
      summarizePayments(
        [
          { payment_method: 'STRIPE', status: 'DUPLICATE', amount: 100 },
          { payment_method: 'STRIPE', status: 'PAID', amount: 100 },
        ],
        100,
      ),
    ).toMatchObject({
      method: 'STRIPE',
      status: 'PAID',
      allocatedAmount: 100,
      paidAmount: 100,
      remainingAmount: 0,
    });
  });
});

import { order_status, payment_method, payment_status } from '@prisma/client';
import {
  arePaymentsFullyPaid,
  hasCodConfirmationInvoiceTrigger,
  isCodConfirmationInvoiceTrigger,
  isPaidInvoiceTrigger,
} from '../use-cases/invoice-issuance.policy';

describe('invoice issuance policy', () => {
  it('issues only when a payment reaches PAID', () => {
    expect(isPaidInvoiceTrigger(payment_status.PAID)).toBe(true);
    expect(isPaidInvoiceTrigger(payment_status.PENDING)).toBe(false);
    expect(isPaidInvoiceTrigger(payment_status.FAILED)).toBe(false);
  });

  it('requires every payment in a mixed group to be paid', () => {
    expect(
      arePaymentsFullyPaid([
        {
          status: payment_status.PAID,
          payment_method: payment_method.CASH,
        },
        {
          status: payment_status.PAID,
          payment_method: payment_method.CARD,
        },
      ]),
    ).toBe(true);
    expect(
      arePaymentsFullyPaid([
        {
          status: payment_status.PAID,
          payment_method: payment_method.CASH,
        },
        {
          status: payment_status.PENDING,
          payment_method: payment_method.CARD,
        },
      ]),
    ).toBe(false);
  });

  it('issues COD only when the order is delivered', () => {
    expect(
      isCodConfirmationInvoiceTrigger(
        payment_method.CASH_ON_DELIVERY,
        order_status.PENDING,
      ),
    ).toBe(false);
    expect(
      isCodConfirmationInvoiceTrigger(
        payment_method.CASH_ON_DELIVERY,
        order_status.CANCELLED,
      ),
    ).toBe(false);
    expect(
      isCodConfirmationInvoiceTrigger(
        payment_method.CASH_ON_DELIVERY,
        order_status.CONFIRMED,
      ),
    ).toBe(false);
    expect(
      hasCodConfirmationInvoiceTrigger(
        [
          {
            status: payment_status.PENDING,
            payment_method: payment_method.CASH_ON_DELIVERY,
          },
        ],
        order_status.SHIPPING,
      ),
    ).toBe(false);
    expect(
      hasCodConfirmationInvoiceTrigger(
        [
          {
            status: payment_status.PENDING,
            payment_method: payment_method.CASH_ON_DELIVERY,
          },
        ],
        order_status.DELIVERED,
      ),
    ).toBe(true);
  });
});

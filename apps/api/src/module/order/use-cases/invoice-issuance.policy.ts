import { order_status, payment_method, payment_status } from '@prisma/client';

type PaymentState = {
  status?: payment_status;
  payment_method?: payment_method;
};

const COD_INVOICE_ORDER_STATUSES = new Set<order_status>([
  order_status.CONFIRMED,
  order_status.PROCESSING,
  order_status.SHIPPING,
  order_status.DELIVERED,
]);

export function isPaidInvoiceTrigger(status: payment_status | undefined) {
  return status === payment_status.PAID;
}

export function arePaymentsFullyPaid(payments: PaymentState[]) {
  return (
    payments.length > 0 &&
    payments.every((payment) => isPaidInvoiceTrigger(payment.status))
  );
}

export function isCodConfirmationInvoiceTrigger(
  paymentMethod: payment_method | undefined,
  nextOrderStatus: order_status,
) {
  return (
    paymentMethod === payment_method.CASH_ON_DELIVERY &&
    COD_INVOICE_ORDER_STATUSES.has(nextOrderStatus)
  );
}

export function hasCodConfirmationInvoiceTrigger(
  payments: PaymentState[],
  nextOrderStatus: order_status,
) {
  return payments.some((payment) =>
    isCodConfirmationInvoiceTrigger(payment.payment_method, nextOrderStatus),
  );
}

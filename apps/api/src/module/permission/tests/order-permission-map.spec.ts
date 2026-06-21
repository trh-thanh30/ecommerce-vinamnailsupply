import { Permission, STAFF_DEFAULT_PERMISSIONS } from '../permission.constants';
import { PERMISSIONS_KEY } from 'app/common/decorators/permissions.decorator';
import { OrderRefundController } from 'app/module/order-refund/order-refund.controller';
import { OrderController } from 'app/module/order/order.controller';
import { PaymentController } from 'app/module/payment/payment.controller';

function permissionsFor(prototype: object, method: string): unknown {
  const handler: unknown = Object.getOwnPropertyDescriptor(
    prototype,
    method,
  )?.value;
  if (typeof handler !== 'function') {
    throw new Error(`Controller method ${method} was not found`);
  }

  return Reflect.getMetadata(PERMISSIONS_KEY, handler);
}

describe('Release 3A order permission mapping', () => {
  it.each([
    ['getStatsAdmin', Permission.ORDER_READ],
    ['findAllAdmin', Permission.ORDER_READ],
    ['suggestCustomers', Permission.ORDER_CREATE],
    ['suggestProducts', Permission.ORDER_CREATE],
    ['createAdminOrder', Permission.ORDER_CREATE],
    ['calculateAdminOrderShipping', Permission.ORDER_CREATE],
    ['confirmAdminOrder', Permission.ORDER_CONFIRM],
    ['findOneAdmin', Permission.ORDER_READ],
    ['downloadInvoiceAdmin', Permission.ORDER_READ],
    ['updateStatus', Permission.ORDER_UPDATE_STATUS],
    ['updatePayment', Permission.ORDER_UPDATE_PAYMENT],
    ['updateInvoiceNumber', Permission.ORDER_UPDATE_INVOICE_NUMBER],
    ['sendConfirmationEmail', Permission.ORDER_SEND_CONFIRMATION],
  ])('maps OrderController.%s to %s', (method, permission) => {
    expect(permissionsFor(OrderController.prototype, method)).toEqual([
      permission,
    ]);
  });

  it.each([
    ['listAllRefundsAdmin', Permission.ORDER_REFUND_READ],
    ['getRefundStatsAdmin', Permission.ORDER_REFUND_READ],
    ['findRefundAdmin', Permission.ORDER_REFUND_READ],
    ['confirmManualRefund', Permission.ORDER_REFUND_CONFIRM],
    ['retryStripeRefund', Permission.ORDER_REFUND_RETRY],
    ['fullRefundOutOfStock', Permission.ORDER_REFUND_CREATE],
    ['partialRefundOutOfStock', Permission.ORDER_REFUND_CREATE],
    ['listRefundsAdmin', Permission.ORDER_REFUND_READ],
  ])('maps OrderRefundController.%s to %s', (method, permission) => {
    expect(permissionsFor(OrderRefundController.prototype, method)).toEqual([
      permission,
    ]);
  });

  it('protects the administrative payment refund', () => {
    expect(permissionsFor(PaymentController.prototype, 'refund')).toEqual([
      Permission.PAYMENT_REFUND,
    ]);
  });

  it.each([
    [OrderController.prototype, 'downloadCustomerInvoice'],
    [OrderController.prototype, 'downloadInvoice'],
    [OrderRefundController.prototype, 'listRefunds'],
    [PaymentController.prototype, 'create'],
    [PaymentController.prototype, 'preview'],
  ])(
    'does not attach admin permissions to customer/public route %s',
    (prototype, method) => {
      expect(permissionsFor(prototype, method)).toBeUndefined();
    },
  );

  it('preserves existing STAFF access and ADMIN-only boundaries', () => {
    for (const permission of [
      Permission.ORDER_READ,
      Permission.ORDER_CREATE,
      Permission.ORDER_CONFIRM,
      Permission.ORDER_UPDATE_STATUS,
      Permission.ORDER_UPDATE_PAYMENT,
      Permission.ORDER_SEND_CONFIRMATION,
      Permission.ORDER_REFUND_READ,
      Permission.ORDER_REFUND_CREATE,
    ]) {
      expect(STAFF_DEFAULT_PERMISSIONS.has(permission)).toBe(true);
    }

    for (const permission of [
      Permission.ORDER_UPDATE_INVOICE_NUMBER,
      Permission.ORDER_REFUND_CONFIRM,
      Permission.ORDER_REFUND_RETRY,
      Permission.PAYMENT_REFUND,
    ]) {
      expect(STAFF_DEFAULT_PERMISSIONS.has(permission)).toBe(false);
    }
  });
});

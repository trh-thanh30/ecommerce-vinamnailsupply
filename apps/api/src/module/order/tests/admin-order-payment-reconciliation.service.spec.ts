import { payment_status } from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import { AdminOrderPaymentReconciliationService } from '../services/admin-order-payment-reconciliation.service';

const tx = { transaction: true };

function payment(
  overrides: Partial<{
    id: string;
    status: payment_status;
    amount: number;
    group_ref: string | null;
    checkout_session_id: string | null;
    gateway_data: Record<string, unknown> | null;
  }> = {},
) {
  return {
    id: 'payment-id',
    status: payment_status.PENDING,
    amount: 20,
    group_ref: null,
    checkout_session_id: null,
    gateway_data: null,
    ...overrides,
  };
}

function buildService() {
  const repository = { updatePayment: jest.fn() };
  return {
    repository,
    service: new AdminOrderPaymentReconciliationService(repository as never),
  };
}

describe('AdminOrderPaymentReconciliationService', () => {
  it('updates a single pending payment to the edited order total', async () => {
    const { service, repository } = buildService();

    const result = await service.reconcile(
      { total_amount: 20, payments: [payment()] },
      25.5,
      tx as never,
    );

    expect(repository.updatePayment).toHaveBeenCalledWith(
      'payment-id',
      expect.objectContaining({ amount: expect.anything() }),
      tx,
    );
    expect(repository.updatePayment.mock.calls[0][1].amount.toString()).toBe(
      '25.5',
    );
    expect(result).toEqual(
      expect.objectContaining({
        previousAllocatedAmount: 20,
        nextAllocatedAmount: 25.5,
        pendingPaymentUpdated: true,
        balanceAfter: 25.5,
      }),
    );
  });

  it('invalidates a local Stripe link when its pending amount changes', async () => {
    const { service, repository } = buildService();

    const result = await service.reconcile(
      {
        total_amount: 20,
        payments: [payment({ checkout_session_id: 'cs_old' })],
      },
      30,
      tx as never,
    );

    expect(repository.updatePayment).toHaveBeenCalledWith(
      'payment-id',
      expect.objectContaining({
        checkout_session_id: null,
        payment_link_url: null,
        payment_link_expires_at: null,
        payment_link_generated_at: null,
        gateway_data: expect.objectContaining({
          invalidated_checkout_session_id: 'cs_old',
          invalidated_reason: 'ORDER_EDIT_TOTAL_CHANGED',
        }),
      }),
      tx,
    );
    expect(result.paymentLinkInvalidated).toBe(true);
  });

  it('preserves paid transaction amounts and reports the new balance', async () => {
    const { service, repository } = buildService();

    const result = await service.reconcile(
      {
        total_amount: 20,
        payments: [payment({ status: payment_status.PAID })],
      },
      25,
      tx as never,
    );

    expect(repository.updatePayment).not.toHaveBeenCalled();
    expect(result).toEqual(
      expect.objectContaining({
        paidAmount: 20,
        balanceBefore: 0,
        balanceAfter: 5,
        pendingPaymentUpdated: false,
      }),
    );
  });

  it('reports a credit balance without mutating a paid payment', async () => {
    const { service, repository } = buildService();

    const result = await service.reconcile(
      {
        total_amount: 20,
        payments: [payment({ status: payment_status.PAID })],
      },
      12,
      tx as never,
    );

    expect(repository.updatePayment).not.toHaveBeenCalled();
    expect(result.balanceAfter).toBe(-8);
  });

  it('requires manual reconciliation for mixed pending allocations', async () => {
    const { service, repository } = buildService();

    await expect(
      service.reconcile(
        {
          total_amount: 20,
          payments: [
            payment({ id: 'cash', amount: 10, group_ref: 'group' }),
            payment({ id: 'card', amount: 10, group_ref: 'group' }),
          ],
        },
        25,
        tx as never,
      ),
    ).rejects.toMatchObject<Partial<BadRequestError>>({
      code: 'ORDER_EDIT_PAYMENT_ALLOCATION_REQUIRED',
    });
    expect(repository.updatePayment).not.toHaveBeenCalled();
  });

  it('ignores duplicate attempts when resolving the active payment', async () => {
    const { service, repository } = buildService();

    const result = await service.reconcile(
      {
        total_amount: 20,
        payments: [
          payment({
            id: 'duplicate',
            status: payment_status.DUPLICATE,
            amount: 99,
          }),
          payment({ id: 'paid', status: payment_status.PAID }),
        ],
      },
      25,
      tx as never,
    );

    expect(repository.updatePayment).not.toHaveBeenCalled();
    expect(result.paidAmount).toBe(20);
  });
});

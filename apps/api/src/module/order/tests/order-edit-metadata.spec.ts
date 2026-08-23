import {
  appendOrderEditHistory,
  buildOrderEditChanges,
} from '../helpers/order-edit-metadata';

describe('order edit metadata', () => {
  it('builds changes only for values that actually changed', () => {
    expect(
      buildOrderEditChanges(
        { receiver_name: 'Jane', receiver_phone: null },
        { receiver_name: 'Jane', receiver_phone: '07123456789' },
      ),
    ).toEqual({
      receiver_phone: { before: null, after: '07123456789' },
    });
  });

  it('appends edit history without overwriting existing metadata', () => {
    const result = appendOrderEditHistory(
      {
        invoiceEmail: { status: 'SENT' },
        cancellation: { previousStatus: 'PENDING' },
        editHistory: [{ id: 'existing-entry' }],
      },
      {
        id: 'new-entry',
        now: new Date('2026-08-22T10:00:00.000Z'),
        type: 'CUSTOMER_INFO',
        actor: {
          id: 'admin-id',
          email: 'admin@example.com',
          full_name: 'Admin User',
        } as never,
        reason: 'Customer requested a phone correction',
        changes: {
          receiver_phone: { before: '0700', after: '0711' },
        },
      },
    );

    expect(result.invoiceEmail).toEqual({ status: 'SENT' });
    expect(result.cancellation).toEqual({ previousStatus: 'PENDING' });
    expect(result.editHistory).toEqual([
      { id: 'existing-entry' },
      {
        id: 'new-entry',
        type: 'CUSTOMER_INFO',
        actor: { userId: 'admin-id', displayName: 'Admin User' },
        reason: 'Customer requested a phone correction',
        changes: {
          receiver_phone: { before: '0700', after: '0711' },
        },
        createdAt: '2026-08-22T10:00:00.000Z',
      },
    ]);
  });
});

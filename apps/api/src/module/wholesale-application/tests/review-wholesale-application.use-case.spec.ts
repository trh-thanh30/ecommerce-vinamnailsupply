import { Logger } from '@nestjs/common';
import {
  notification_scope,
  wholesale_application_status,
} from '@prisma/client';
import { ReviewWholesaleApplicationUseCase } from '../use-cases/review-wholesale-application.use-case';

function setup(
  status: wholesale_application_status = wholesale_application_status.PENDING,
  userId: string | null = 'user-1',
) {
  let committed = false;
  const application = {
    id: 'application-1',
    status,
    full_name: 'Alice Buyer',
    email: 'alice@example.com',
    business_name: 'Alice Nails',
    customer_id: userId ? 'customer-1' : null,
    customer: userId ? { user_id: userId } : null,
  };
  const tx = {
    customer: {
      findUnique: jest
        .fn()
        .mockResolvedValue(
          userId
            ? { id: 'customer-1', user_id: userId, is_guest: false }
            : null,
        ),
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({
        id: 'created-customer',
        user_id: null,
      }),
      update: jest.fn().mockResolvedValue({}),
    },
  };
  const repository = {
    transaction: jest.fn(
      async (callback: (client: typeof tx) => Promise<unknown>) => {
        const result = await callback(tx);
        committed = true;
        return result;
      },
    ),
    findById: jest.fn().mockResolvedValue(application),
    update: jest.fn().mockImplementation((_id: string, data: object) =>
      Promise.resolve({
        ...application,
        ...data,
      }),
    ),
  };
  const email = {
    sendJob: jest.fn().mockImplementation(() => {
      expect(committed).toBe(true);
      return Promise.resolve();
    }),
  };
  const notifications = {
    execute: jest.fn().mockImplementation(() => {
      expect(committed).toBe(true);
      return Promise.resolve();
    }),
  };
  // Partial dependency mocks exercise the review boundary without real deliveries.
  const useCase = new ReviewWholesaleApplicationUseCase(
    repository as never,

    email as never,

    notifications as never,
  );
  return { useCase, repository, email, notifications, tx };
}

describe('Wholesale application review messages', () => {
  it.each([
    wholesale_application_status.APPROVED,
    wholesale_application_status.REJECTED,
  ])(
    'queues %s email and notifies the linked account after commit without sharing admin notes',
    async (status) => {
      const { useCase, email, notifications, tx } = setup();
      await useCase.execute('application-1', { id: 'admin-1' }, status, {
        admin_note: 'Internal only',
      });
      expect(email.sendJob).toHaveBeenCalledWith({
        to: 'alice@example.com',
        template: 'wholesale-application-reviewed',
        idempotencyKey: `wholesale-review:application-1:${status}`,
        context: {
          subject:
            status === 'APPROVED'
              ? 'Your wholesale application has been approved'
              : 'Your wholesale application update',
          fullName: 'Alice Buyer',
          businessName: 'Alice Nails',
          approved: status === 'APPROVED',
          hasCustomer: true,
        },
      });
      expect(notifications.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          type: `WHOLESALE_APPLICATION_${status}`,
          scope: notification_scope.USER,
          target_user_ids: ['user-1'],
        }),
      );
      expect(JSON.stringify(email.sendJob.mock.calls)).not.toContain(
        'Internal only',
      );
      expect(JSON.stringify(notifications.execute.mock.calls)).not.toContain(
        'Internal only',
      );
      expect(tx.customer.update).toHaveBeenCalledTimes(
        status === 'APPROVED' ? 1 : 0,
      );
    },
  );

  it('emails an unlinked applicant without creating an account notification', async () => {
    const { useCase, email, notifications } = setup(
      wholesale_application_status.PENDING,
      null,
    );
    await useCase.execute('application-1', { id: 'admin-1' }, 'APPROVED', {});
    expect(email.sendJob).toHaveBeenCalledTimes(1);
    expect(notifications.execute).not.toHaveBeenCalled();
  });

  it('links an unlinked application to the matching account customer and upgrades its tier', async () => {
    const { useCase, repository, tx } = setup(
      wholesale_application_status.PENDING,
      null,
    );
    tx.customer.findFirst.mockResolvedValueOnce({
      id: 'matched-customer',
      user_id: 'matched-user',
      is_guest: false,
    });

    await useCase.execute('application-1', { id: 'admin-1' }, 'APPROVED', {});

    expect(tx.customer.findFirst).toHaveBeenCalledWith({
      where: {
        user: {
          email: {
            equals: 'alice@example.com',
            mode: 'insensitive',
          },
        },
      },
      select: { id: true, user_id: true, is_guest: true },
    });
    expect(tx.customer.update).toHaveBeenCalledWith({
      where: { id: 'matched-customer' },
      data: { customer_tier: 'WHOLESALE' },
    });
    expect(repository.update).toHaveBeenCalledWith(
      'application-1',
      expect.objectContaining({ customer_id: 'matched-customer' }),
      tx,
    );
  });

  it('prefers a registered account over the anonymous customer attached to the application', async () => {
    const { useCase, repository, tx } = setup();
    repository.findById.mockResolvedValue({
      id: 'application-1',
      status: wholesale_application_status.PENDING,
      full_name: 'Alice Buyer',
      email: 'alice@example.com',
      phone: '07123456789',
      business_name: 'Alice Nails',
      customer_id: 'guest-customer',
      customer: { user_id: null },
    });
    tx.customer.findUnique.mockResolvedValue({
      id: 'guest-customer',
      user_id: null,
      is_guest: true,
    });
    tx.customer.findFirst.mockResolvedValueOnce({
      id: 'registered-customer',
      user_id: 'user-1',
      is_guest: false,
    });

    await useCase.execute('application-1', { id: 'admin-1' }, 'APPROVED', {});

    expect(tx.customer.update).toHaveBeenCalledWith({
      where: { id: 'registered-customer' },
      data: { customer_tier: 'WHOLESALE' },
    });
    expect(repository.update).toHaveBeenCalledWith(
      'application-1',
      expect.objectContaining({ customer_id: 'registered-customer' }),
      tx,
    );
  });

  it('creates a wholesale customer profile when an approved applicant has no customer yet', async () => {
    const { useCase, repository, tx } = setup(
      wholesale_application_status.PENDING,
      null,
    );

    await useCase.execute('application-1', { id: 'admin-1' }, 'APPROVED', {});

    expect(tx.customer.create).toHaveBeenCalledWith({
      data: {
        username: 'Alice Buyer',
        email: 'alice@example.com',
        phone: undefined,
        customer_tier: 'WHOLESALE',
        is_guest: false,
      },
      select: { id: true, user_id: true, is_guest: true },
    });
    expect(repository.update).toHaveBeenCalledWith(
      'application-1',
      expect.objectContaining({ customer_id: 'created-customer' }),
      tx,
    );
  });

  it('does not send messages when the transaction fails', async () => {
    const { useCase, repository, email, notifications } = setup();
    repository.update.mockRejectedValue(new Error('Database unavailable'));
    await expect(
      useCase.execute('application-1', { id: 'admin-1' }, 'APPROVED', {}),
    ).rejects.toThrow('Database unavailable');
    expect(email.sendJob).not.toHaveBeenCalled();
    expect(notifications.execute).not.toHaveBeenCalled();
  });

  it('does not resend messages for an already reviewed application', async () => {
    const { useCase, email, notifications } = setup(
      wholesale_application_status.APPROVED,
    );
    await expect(
      useCase.execute('application-1', { id: 'admin-1' }, 'APPROVED', {}),
    ).rejects.toThrow('already been reviewed');
    expect(email.sendJob).not.toHaveBeenCalled();
    expect(notifications.execute).not.toHaveBeenCalled();
  });

  it('keeps the committed review when email queuing fails and still creates the account notification', async () => {
    const { useCase, email, notifications } = setup();
    email.sendJob.mockRejectedValue(new Error('Queue unavailable'));
    const log = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    try {
      await expect(
        useCase.execute('application-1', { id: 'admin-1' }, 'APPROVED', {}),
      ).resolves.toMatchObject({ status: 'APPROVED' });
      expect(notifications.execute).toHaveBeenCalledTimes(1);
      expect(log).toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  it('keeps email delivery independent when the account notification fails', async () => {
    const { useCase, email, notifications } = setup();
    notifications.execute.mockRejectedValue(
      new Error('Notification unavailable'),
    );
    const log = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    try {
      await expect(
        useCase.execute('application-1', { id: 'admin-1' }, 'REJECTED', {}),
      ).resolves.toMatchObject({ status: 'REJECTED' });
      expect(email.sendJob).toHaveBeenCalledTimes(1);
      expect(log).toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });
});

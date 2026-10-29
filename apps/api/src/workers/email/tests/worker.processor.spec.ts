import { EmailProcessor } from '../worker.processor';

describe('EmailProcessor', () => {
  it('delegates opaque auth recovery jobs without treating them as email jobs', async () => {
    const emailService = {
      sendEmail: jest.fn(),
      sendTemplatedEmail: jest.fn(),
    };
    const authRecoveryProcessor = {
      process: jest.fn().mockResolvedValue(undefined),
    };
    const deliveryTracker = {
      markSent: jest.fn(),
      markFailed: jest.fn(),
    };
    const processor = new EmailProcessor(
      emailService as any,
      authRecoveryProcessor as any,
      deliveryTracker as any,
    );
    const data = {
      kind: 'auth-recovery' as const,
      action: 'forgot-password' as const,
      email: 'account@example.com',
    };

    await processor.process({ data } as any);

    expect(authRecoveryProcessor.process).toHaveBeenCalledWith(data);
    expect(emailService.sendEmail).not.toHaveBeenCalled();
    expect(emailService.sendTemplatedEmail).not.toHaveBeenCalled();
    expect(deliveryTracker.markSent).not.toHaveBeenCalled();
  });

  it('marks a tracked invoice email as sent after SMTP accepts it', async () => {
    const emailService = {
      sendEmail: jest.fn(),
      sendTemplatedEmail: jest.fn().mockResolvedValue(undefined),
    };
    const deliveryTracker = {
      markSent: jest.fn().mockResolvedValue(undefined),
      markFailed: jest.fn(),
    };
    const processor = new EmailProcessor(
      emailService as any,
      { process: jest.fn() } as any,
      deliveryTracker as any,
    );
    const tracking = {
      type: 'order-invoice' as const,
      orderId: 'order-id',
      invoiceNumber: 'INV000142',
      trackingId: 'tracking-id',
    };

    const updateData = jest.fn().mockResolvedValue(undefined);
    await processor.process({
      id: 'job-id',
      data: {
        to: 'customer@example.com',
        template: 'order-invoice',
        context: { subject: 'Invoice' },
        deliveryTracking: tracking,
      },
      updateProgress: jest.fn(),
      updateData,
    } as any);

    expect(deliveryTracker.markSent).toHaveBeenCalledWith(tracking);
    expect(updateData).toHaveBeenCalledWith(
      expect.objectContaining({ deliveryAcceptedAt: expect.any(String) }),
    );
  });

  it('retries only delivery tracking after SMTP was already accepted', async () => {
    const emailService = {
      sendEmail: jest.fn(),
      sendTemplatedEmail: jest.fn(),
    };
    const deliveryTracker = {
      markSent: jest.fn().mockResolvedValue(undefined),
      markFailed: jest.fn(),
    };
    const processor = new EmailProcessor(
      emailService as any,
      { process: jest.fn() } as any,
      deliveryTracker as any,
    );
    const tracking = {
      type: 'order-invoice' as const,
      orderId: 'order-id',
      invoiceNumber: 'INV000142',
      trackingId: 'tracking-id',
    };

    await processor.process({
      id: 'job-id',
      data: {
        to: 'customer@example.com',
        template: 'order-invoice',
        context: { subject: 'Invoice' },
        deliveryTracking: tracking,
        deliveryAcceptedAt: '2026-08-20T00:00:00.000Z',
      },
      updateProgress: jest.fn(),
    } as any);

    expect(emailService.sendTemplatedEmail).not.toHaveBeenCalled();
    expect(deliveryTracker.markSent).toHaveBeenCalledWith(tracking);
  });

  it('marks a tracked invoice email as failed only after its final attempt', async () => {
    const deliveryTracker = {
      markSent: jest.fn(),
      markFailed: jest.fn().mockResolvedValue(undefined),
    };
    const processor = new EmailProcessor(
      { sendEmail: jest.fn(), sendTemplatedEmail: jest.fn() } as any,
      { process: jest.fn() } as any,
      deliveryTracker as any,
    );
    const tracking = {
      type: 'order-invoice' as const,
      orderId: 'order-id',
      invoiceNumber: 'INV000142',
      trackingId: 'tracking-id',
    };
    const job = {
      id: 'job-id',
      data: { deliveryTracking: tracking },
      opts: { attempts: 3 },
      attemptsMade: 2,
    } as any;

    await processor.onFailed(job, new Error('SMTP unavailable'));
    expect(deliveryTracker.markFailed).not.toHaveBeenCalled();

    job.attemptsMade = 3;
    await processor.onFailed(job, new Error('SMTP unavailable'));
    expect(deliveryTracker.markFailed).toHaveBeenCalledWith(tracking);
  });

  it('does not report SMTP failure when only SENT audit persistence exhausted retries', async () => {
    const deliveryTracker = {
      markSent: jest.fn(),
      markFailed: jest.fn(),
    };
    const processor = new EmailProcessor(
      { sendEmail: jest.fn(), sendTemplatedEmail: jest.fn() } as any,
      { process: jest.fn() } as any,
      deliveryTracker as any,
    );

    await processor.onFailed(
      {
        id: 'job-id',
        data: {
          deliveryAcceptedAt: '2026-08-20T00:00:00.000Z',
          deliveryTracking: {
            type: 'order-invoice',
            orderId: 'order-id',
            invoiceNumber: 'INV000142',
            trackingId: 'tracking-id',
          },
        },
        opts: { attempts: 6 },
        attemptsMade: 6,
      } as any,
      new Error('Database unavailable'),
    );

    expect(deliveryTracker.markFailed).not.toHaveBeenCalled();
  });
});

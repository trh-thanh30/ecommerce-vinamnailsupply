import { EmailProcessor } from './worker.processor';

describe('EmailProcessor', () => {
  it('delegates opaque auth recovery jobs without treating them as email jobs', async () => {
    const emailService = {
      sendEmail: jest.fn(),
      sendTemplatedEmail: jest.fn(),
    };
    const authRecoveryProcessor = {
      process: jest.fn().mockResolvedValue(undefined),
    };
    const processor = new EmailProcessor(
      emailService as any,
      authRecoveryProcessor as any,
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
  });
});

import { AuthRecoveryProcessorService } from '../services/auth-recovery.processor.service';

describe('AuthRecoveryProcessorService', () => {
  function createService(options?: {
    user?: { is_verified: boolean } | null;
    sessionEmail?: string | null;
  }) {
    const findUnique = jest
      .fn()
      .mockResolvedValue(options?.user === undefined ? null : options.user);
    const generate = jest.fn().mockResolvedValue({
      code: '123456',
      expiresAt: Date.now() + 15 * 60 * 1000,
    });
    const getEmail = jest.fn().mockResolvedValue(options?.sessionEmail ?? null);
    const deleteSession = jest.fn().mockResolvedValue(undefined);
    const extendSession = jest.fn().mockResolvedValue(undefined);
    const sendTemplatedEmail = jest.fn().mockResolvedValue(undefined);

    const service = new AuthRecoveryProcessorService(
      { user: { findUnique } } as any,
      { generate } as any,
      { getEmail, deleteSession, extendSession } as any,
      { sendTemplatedEmail } as any,
    );

    return {
      service,
      findUnique,
      generate,
      getEmail,
      deleteSession,
      extendSession,
      sendTemplatedEmail,
    };
  }

  it('does not generate or send a reset code for an unknown account', async () => {
    const context = createService({ user: null });

    await context.service.process({
      kind: 'auth-recovery',
      action: 'forgot-password',
      email: 'unknown@example.com',
    });

    expect(context.findUnique).toHaveBeenCalled();
    expect(context.generate).not.toHaveBeenCalled();
    expect(context.sendTemplatedEmail).not.toHaveBeenCalled();
  });

  it('generates and sends a reset code for an existing account', async () => {
    const context = createService({ user: { is_verified: true } });

    await context.service.process({
      kind: 'auth-recovery',
      action: 'forgot-password',
      email: 'account@example.com',
    });

    expect(context.generate).toHaveBeenCalledWith(
      expect.objectContaining({
        namespace: 'password_reset',
        subject: 'account@example.com',
      }),
    );
    expect(context.sendTemplatedEmail).toHaveBeenCalledWith(
      'account@example.com',
      'forgot-password',
      expect.objectContaining({ code: '123456', ttl: 15 }),
    );
  });

  it('resolves resend state only inside the worker', async () => {
    const context = createService({
      user: { is_verified: false },
      sessionEmail: 'account@example.com',
    });

    await context.service.process({
      kind: 'auth-recovery',
      action: 'resend-verification',
      sessionId: 'opaque-session',
    });

    expect(context.getEmail).toHaveBeenCalledWith('opaque-session');
    expect(context.sendTemplatedEmail).toHaveBeenCalledWith(
      'account@example.com',
      'verification',
      expect.objectContaining({ code: '123456', ttl: 15 }),
    );
    expect(context.extendSession).toHaveBeenCalledWith('opaque-session');
  });
});

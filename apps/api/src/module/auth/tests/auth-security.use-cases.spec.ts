import { user_role, user_status } from '@prisma/client';
import { ForgotPasswordUseCase } from '../use-cases/forgot-password.usecase';
import { LoginUserUseCase } from '../use-cases/login-user.usecase';
import { RequestVerificationUseCase } from '../use-cases/request-verification.usecase';
import { ResetPasswordUseCase } from '../use-cases/reset-password.usecase';
import { ResendVerificationUseCase } from '../use-cases/resend-verification.usecase';
import { VerifyAccountUseCase } from '../use-cases/verify-account.usecase';

jest.mock('module/user/user.service', () => ({
  UsersService: class UsersService {},
}));

describe('auth security use cases', () => {
  describe('LoginUserUseCase', () => {
    const dto = {
      usernameOrEmail: 'public-admin@example.com',
      password: 'wrong-password',
    };

    it('runs a dummy password comparison when the account does not exist', async () => {
      const comparePasswordOrDummy = jest.fn().mockResolvedValue(false);
      const useCase = new LoginUserUseCase(
        { user: { findFirst: jest.fn().mockResolvedValue(null) } } as any,
        { comparePasswordOrDummy } as any,
        {} as any,
        {} as any,
      );

      await expect(useCase.execute(dto, user_role.ADMIN)).rejects.toThrow(
        'Invalid email/username or password',
      );
      expect(comparePasswordOrDummy).toHaveBeenCalledTimes(1);
      expect(comparePasswordOrDummy).toHaveBeenCalledWith(
        dto.password,
        undefined,
      );
    });

    it('uses the same public error for a wrong password and a wrong role', async () => {
      const user = {
        id: 'user-1',
        email: 'public-admin@example.com',
        username: 'public-admin',
        password: 'password-hash',
        role: user_role.USER,
        status: user_status.ACTIVE,
        is_verified: true,
        customer: null,
      } as any;
      const comparePasswordOrDummy = jest.fn().mockResolvedValue(true);
      const useCase = new LoginUserUseCase(
        { user: { findFirst: jest.fn().mockResolvedValue(user) } } as any,
        { comparePasswordOrDummy } as any,
        {} as any,
        {} as any,
      );

      await expect(useCase.execute(dto, user_role.ADMIN)).rejects.toThrow(
        'Invalid email/username or password',
      );
      expect(comparePasswordOrDummy).toHaveBeenCalledWith(
        dto.password,
        'password-hash',
      );
    });
  });

  it('dispatches forgot-password without looking up the account', async () => {
    const createSession = jest.fn().mockResolvedValue('opaque-session');
    const queueAuthRecovery = jest.fn().mockResolvedValue(undefined);
    const useCase = new ForgotPasswordUseCase(
      { createSession } as any,
      { queueAuthRecovery } as any,
    );

    await expect(
      useCase.execute({ email: 'account@example.com' }),
    ).resolves.toBe('opaque-session');
    expect(createSession).toHaveBeenCalledWith('account@example.com');
    expect(queueAuthRecovery).toHaveBeenCalledWith({
      action: 'forgot-password',
      email: 'account@example.com',
    });
  });

  it('dispatches verification without looking up account status', async () => {
    const createSession = jest.fn().mockResolvedValue('opaque-session');
    const queueAuthRecovery = jest.fn().mockResolvedValue(undefined);
    const useCase = new RequestVerificationUseCase(
      { createSession } as any,
      { queueAuthRecovery } as any,
    );

    await expect(
      useCase.execute({ email: 'account@example.com' }),
    ).resolves.toEqual({ sessionId: 'opaque-session' });
    expect(queueAuthRecovery).toHaveBeenCalledWith({
      action: 'request-verification',
      email: 'account@example.com',
    });
  });

  it('revokes the stored refresh token after a successful password reset', async () => {
    const update = jest.fn().mockResolvedValue({});
    const useCase = new ResetPasswordUseCase(
      { verifyAndConsume: jest.fn().mockResolvedValue(true) } as any,
      {
        getEmail: jest.fn().mockResolvedValue('admin@example.com'),
        deleteSession: jest.fn().mockResolvedValue(undefined),
      } as any,
      {
        user: {
          findUnique: jest.fn().mockResolvedValue({ id: 'admin-1' }),
          update,
        },
      } as any,
      { hashPassword: jest.fn().mockResolvedValue('new-password-hash') } as any,
    );

    await useCase.execute({
      sessionId: 'session-1',
      code: '123456',
      password: 'new-password',
      confirmPassword: 'new-password',
    });

    expect(update).toHaveBeenCalledWith({
      where: { email: 'admin@example.com' },
      data: {
        password: 'new-password-hash',
        refresh_token: null,
      },
    });
  });

  it('does not reveal an unknown account through verify errors', async () => {
    const findUnique = jest.fn();
    const useCase = new VerifyAccountUseCase(
      { verifyAndConsume: jest.fn().mockResolvedValue(false) } as any,
      { getEmail: jest.fn().mockResolvedValue('unknown@example.com') } as any,
      { user: { findUnique } } as any,
    );

    await expect(
      useCase.execute({ sessionId: 'opaque-session', code: '000000' }),
    ).rejects.toThrow('Invalid or expired verification code');
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('does not reveal an unknown account through reset-password errors', async () => {
    const findUnique = jest.fn();
    const useCase = new ResetPasswordUseCase(
      { verifyAndConsume: jest.fn().mockResolvedValue(false) } as any,
      { getEmail: jest.fn().mockResolvedValue('unknown@example.com') } as any,
      { user: { findUnique } } as any,
      {} as any,
    );

    await expect(
      useCase.execute({
        sessionId: 'opaque-session',
        code: '000000',
        password: 'new-password',
        confirmPassword: 'new-password',
      }),
    ).rejects.toThrow('Invalid or expired verification code');
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('dispatches resend-verification without resolving the session', async () => {
    const queueAuthRecovery = jest.fn().mockResolvedValue(undefined);
    const useCase = new ResendVerificationUseCase({
      queueAuthRecovery,
    } as any);

    await expect(
      useCase.execute({ sessionId: 'opaque-session' }),
    ).resolves.toBeUndefined();
    expect(queueAuthRecovery).toHaveBeenCalledWith({
      action: 'resend-verification',
      sessionId: 'opaque-session',
    });
  });
});

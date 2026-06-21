import { customer_tier, user_role, user_status } from '@prisma/client';
import { LoginUserUseCase } from '../use-cases/login-user.usecase';

function user(role: user_role) {
  return {
    id: 'user-1',
    email: 'staff@example.com',
    username: 'staff',
    password: 'hashed-password',
    role,
    status: user_status.ACTIVE,
    is_verified: true,
    customer: null,
  };
}

describe('LoginUserUseCase role restrictions', () => {
  function useCaseFor(role: user_role) {
    const prisma = {
      user: {
        findFirst: jest.fn().mockResolvedValue(user(role)),
        update: jest.fn().mockResolvedValue(undefined),
      },
    };
    const tokenService = {
      generateTokenPair: jest.fn().mockReturnValue({
        access_token: 'access-token',
        refresh_token: 'refresh-token',
      }),
    };

    return new LoginUserUseCase(
      prisma as any,
      { comparePassword: jest.fn().mockResolvedValue(true) } as any,
      tokenService as any,
      {} as any,
    );
  }

  it('allows STAFF to sign in to an ADMIN-or-STAFF app', async () => {
    const result = await useCaseFor(user_role.STAFF).execute(
      { usernameOrEmail: 'staff@example.com', password: 'password' },
      [user_role.ADMIN, user_role.STAFF],
    );

    expect(result.user.role).toBe(user_role.STAFF);
    expect(result.user.customer_tier).toBe(customer_tier.MEMBER);
  });

  it('does not allow USER to sign in to the admin app', async () => {
    await expect(
      useCaseFor(user_role.USER).execute(
        { usernameOrEmail: 'user@example.com', password: 'password' },
        [user_role.ADMIN, user_role.STAFF],
      ),
    ).rejects.toThrow('Invalid email/username or password');
  });
});

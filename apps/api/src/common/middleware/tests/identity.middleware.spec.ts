jest.mock('uuid', () => ({
  validate: jest.fn().mockReturnValue(true),
  v4: jest.fn().mockReturnValue('729599d2-d8d8-487c-a50b-9d0203a276dd'),
}));

import { IdentityMiddleware } from '../identity.middleware';

describe('IdentityMiddleware', () => {
  it('rotates a guest cookie that belongs to a linked customer', async () => {
    const customerService = {
      findById: jest.fn().mockResolvedValue({
        id: '591cc2a6-365b-42b9-9339-168b003d468e',
        user_id: 'user-1',
      }),
      resolveOrCreateCustomer: jest.fn(),
    };
    const tokenService = {
      verifyAccessToken: jest.fn(),
    };
    const middleware = new IdentityMiddleware(
      {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 604_800_000,
        path: '/',
        domain: undefined,
        partitioned: false,
      } as any,
      customerService as any,
      tokenService as any,
    );
    const request = {
      cookies: {
        guest_id: '591cc2a6-365b-42b9-9339-168b003d468e',
      },
      headers: {},
    } as any;
    const response = {
      cookie: jest.fn(),
    } as any;
    const next = jest.fn();

    await middleware.use(request, response, next);

    expect(request.guestId).not.toBe('591cc2a6-365b-42b9-9339-168b003d468e');
    expect(response.cookie).toHaveBeenCalledWith(
      'guest_id',
      request.guestId,
      expect.objectContaining({ path: '/', sameSite: 'lax' }),
    );
    expect(request.customerId).toBeUndefined();
    expect(next).toHaveBeenCalledTimes(1);
  });
});

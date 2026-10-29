import { user_role, user_status } from '@prisma/client';
import { AdminEmailRecipientResolver } from '../admin-email-recipient.resolver';

describe('AdminEmailRecipientResolver', () => {
  it('returns only active admin identities selected by the database policy', async () => {
    const findMany = jest
      .fn()
      .mockResolvedValue([{ id: 'admin-1', email: 'owner@example.com' }]);
    const resolver = new AdminEmailRecipientResolver({
      user: { findMany },
    } as any);

    await expect(resolver.resolve()).resolves.toEqual([
      { id: 'admin-1', email: 'owner@example.com' },
    ]);
    expect(findMany).toHaveBeenCalledWith({
      where: {
        role: user_role.ADMIN,
        status: user_status.ACTIVE,
      },
      select: {
        id: true,
        email: true,
      },
    });
  });
});

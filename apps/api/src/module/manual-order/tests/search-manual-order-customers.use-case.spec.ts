import { customer_tier } from '@prisma/client';
import { SearchManualOrderCustomersUseCase } from '../use-cases/search-manual-order-customers.use-case';
import { buildCustomer } from './manual-order-test-helpers';

describe('SearchManualOrderCustomersUseCase', () => {
  it('returns no suggestions for blank query', async () => {
    const repository = { searchCustomers: jest.fn() };

    await expect(
      new SearchManualOrderCustomersUseCase(repository as any).execute('   '),
    ).resolves.toEqual([]);
    expect(repository.searchCustomers).not.toHaveBeenCalled();
  });

  it('maps online and offline customer suggestions', async () => {
    const repository = {
      searchCustomers: jest.fn().mockResolvedValue([
        buildCustomer({
          id: 'offline',
          user_id: null,
          username: 'Offline Jane',
          customer_tier: customer_tier.WHOLESALE,
        }),
        buildCustomer({
          id: 'online',
          user_id: 'user-1',
          user: { full_name: 'Online Jane' },
          addresses: [],
        }),
      ]),
    };

    const result = await new SearchManualOrderCustomersUseCase(
      repository as any,
    ).execute('jane', 99);

    expect(repository.searchCustomers).toHaveBeenCalledWith('jane', 20);
    expect(result).toEqual([
      expect.objectContaining({
        id: 'offline',
        name: 'Offline Jane',
        is_offline: true,
        customer_tier: customer_tier.WHOLESALE,
        address: '1 Test Street',
      }),
      expect.objectContaining({
        id: 'online',
        name: 'Online Jane',
        is_offline: false,
        address: '',
      }),
    ]);
  });
});

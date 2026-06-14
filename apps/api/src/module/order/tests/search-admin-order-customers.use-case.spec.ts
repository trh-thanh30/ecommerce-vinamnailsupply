import { SearchAdminOrderCustomersUseCase } from '../use-cases/search-admin-order-customers.use-case';

function buildRepository(overrides: Record<string, unknown> = {}) {
  return {
    searchCustomers: jest.fn().mockResolvedValue([
      {
        id: 'customer-id',
        user_id: 'user-id',
        username: 'janedoe',
        email: 'jane@example.com',
        phone: '0123456789',
        customer_tier: 'MEMBER',
        user: { full_name: 'Jane Doe' },
        _count: { addresses: 2 },
        addresses: [
          {
            id: 'default-address-id',
            is_default: true,
            address_line1: '1 Default Street',
            address_line2: null,
            city: 'London',
            state: null,
            country: 'United Kingdom',
          },
        ],
      },
    ]),
    ...overrides,
  };
}

describe('SearchAdminOrderCustomersUseCase', () => {
  it('returns customer identity with address metadata instead of a submit address snapshot', async () => {
    const repository = buildRepository();
    const useCase = new SearchAdminOrderCustomersUseCase(repository as any);

    const result = await useCase.execute('jane');

    expect(repository.searchCustomers).toHaveBeenCalledWith('jane', 8);
    expect(result[0]).toEqual({
      id: 'customer-id',
      name: 'Jane Doe',
      email: 'jane@example.com',
      phone: '0123456789',
      customer_tier: 'MEMBER',
      is_offline: false,
      address_count: 2,
      default_address_summary: '1 Default Street, London, United Kingdom',
    });
    expect(result[0]).not.toHaveProperty('address_id');
    expect(result[0]).not.toHaveProperty('address_line1');
  });

  it('does not invent a shipping address when the customer has no default address preview', async () => {
    const repository = buildRepository({
      searchCustomers: jest.fn().mockResolvedValue([
        {
          id: 'customer-id',
          user_id: null,
          username: 'offline',
          email: 'offline@example.com',
          phone: '',
          customer_tier: 'MEMBER',
          user: null,
          _count: { addresses: 3 },
          addresses: [],
        },
      ]),
    });
    const useCase = new SearchAdminOrderCustomersUseCase(repository as any);

    const result = await useCase.execute('offline');

    expect(result[0]).toEqual(
      expect.objectContaining({
        is_offline: true,
        address_count: 3,
        default_address_summary: '',
      }),
    );
  });
});

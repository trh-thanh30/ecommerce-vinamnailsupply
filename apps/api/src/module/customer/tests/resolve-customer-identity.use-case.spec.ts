import { ResolveCustomerIdentityUseCase } from '../use-cases/resolve-customer-identity.use-case';

function makeRepository(overrides: Record<string, unknown> = {}) {
  return {
    findByUserId: jest.fn().mockResolvedValue(null),
    findUnlinkedByEmailOrPhone: jest.fn().mockResolvedValue(null),
    linkCustomerToUser: jest.fn(),
    createUserCustomer: jest.fn().mockResolvedValue({ id: 'customer-1' }),
    findById: jest.fn(),
    findGuestById: jest.fn().mockResolvedValue(null),
    updateGuestLastSeen: jest.fn(),
    createGuest: jest.fn().mockResolvedValue({ id: 'guest-1' }),
    ...overrides,
  } as any;
}

describe('ResolveCustomerIdentityUseCase', () => {
  it('returns existing customer for an authenticated user', async () => {
    const repository = makeRepository({
      findByUserId: jest.fn().mockResolvedValue({ id: 'customer-1' }),
    });
    const useCase = new ResolveCustomerIdentityUseCase(repository);

    await expect(useCase.execute({ userId: 'user-1' })).resolves.toEqual({
      id: 'customer-1',
    });
    expect(repository.createUserCustomer).not.toHaveBeenCalled();
  });

  it('links an unlinked customer to an authenticated user', async () => {
    const repository = makeRepository({
      findUnlinkedByEmailOrPhone: jest
        .fn()
        .mockResolvedValue({ id: 'customer-1' }),
      linkCustomerToUser: jest.fn().mockResolvedValue({ id: 'customer-1' }),
    });
    const useCase = new ResolveCustomerIdentityUseCase(repository);

    await useCase.execute({
      userId: 'user-1',
      email: 'a@example.com',
      phone: '012345',
    });

    expect(repository.linkCustomerToUser).toHaveBeenCalledWith(
      'customer-1',
      'user-1',
    );
  });

  it('creates a user customer when no existing customer matches', async () => {
    const repository = makeRepository();
    const useCase = new ResolveCustomerIdentityUseCase(repository);

    await useCase.execute({
      userId: 'user-1',
      email: 'a@example.com',
      username: 'alice',
    });

    expect(repository.createUserCustomer).toHaveBeenCalledWith({
      userId: 'user-1',
      email: 'a@example.com',
      phone: undefined,
      username: 'alice',
    });
  });

  it('returns existing guest customer without creating a new one', async () => {
    const guest = { id: 'guest-1', user_id: null };
    const repository = makeRepository({
      findGuestById: jest.fn().mockResolvedValue(guest),
      updateGuestLastSeen: jest.fn().mockResolvedValue(guest),
    });
    const useCase = new ResolveCustomerIdentityUseCase(repository);

    await expect(
      useCase.resolveOrCreateGuestCustomer('guest-1'),
    ).resolves.toEqual(guest);
    expect(repository.updateGuestLastSeen).toHaveBeenCalledWith(guest);
    expect(repository.createGuest).not.toHaveBeenCalled();
  });

  it('creates a guest customer lazily when needed', async () => {
    const repository = makeRepository();
    const useCase = new ResolveCustomerIdentityUseCase(repository);

    await useCase.resolveOrCreateGuestCustomer('guest-1');

    expect(repository.createGuest).toHaveBeenCalledWith('guest-1');
  });

  it('does not expose a guest customer that was linked to a user', async () => {
    const repository = makeRepository({
      findGuestById: jest.fn().mockResolvedValue({
        id: 'guest-1',
        user_id: 'user-1',
      }),
    });
    const useCase = new ResolveCustomerIdentityUseCase(repository);

    await expect(
      useCase.findExistingGuestCustomer('guest-1'),
    ).resolves.toBeNull();
  });

  it('does not reuse a customer linked to a user for guest writes', async () => {
    const repository = makeRepository({
      findGuestById: jest.fn().mockResolvedValue({
        id: 'guest-1',
        user_id: 'user-1',
      }),
    });
    const useCase = new ResolveCustomerIdentityUseCase(repository);

    await expect(
      useCase.resolveOrCreateGuestCustomer('guest-1'),
    ).rejects.toThrow('Guest identity is no longer available');
    expect(repository.updateGuestLastSeen).not.toHaveBeenCalled();
  });

  it('throws when no user or guest identity can be resolved', async () => {
    const useCase = new ResolveCustomerIdentityUseCase(makeRepository());

    await expect(useCase.execute({})).rejects.toThrow(
      'Unable to resolve identity',
    );
  });
});

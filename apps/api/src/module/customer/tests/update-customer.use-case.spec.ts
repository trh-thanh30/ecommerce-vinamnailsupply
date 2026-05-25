import { customer_tier, user_role } from '@prisma/client';
import { UpdateCustomerUseCase } from '../use-cases/update-customer.use-case';

const admin = { role: user_role.ADMIN } as any;

function makeCustomer(overrides: Record<string, unknown> = {}) {
  return {
    id: 'customer-1',
    email: 'old@example.com',
    username: 'oldname',
    phone: '012345',
    user_id: 'user-1',
    loyalty_enabled: false,
    customer_tier: customer_tier.MEMBER,
    user: {
      id: 'user-1',
      email: 'old@example.com',
      username: 'oldname',
      phone: '012345',
    },
    ...overrides,
  } as any;
}

function makeRepository(overrides: Record<string, unknown> = {}) {
  return {
    findByIdWithUser: jest.fn().mockResolvedValue(makeCustomer()),
    findCustomerConflict: jest.fn().mockResolvedValue(null),
    findUserConflict: jest.fn().mockResolvedValue(null),
    updateCustomerAndUser: jest.fn().mockResolvedValue({ id: 'customer-1' }),
    ...overrides,
  } as any;
}

describe('UpdateCustomerUseCase', () => {
  it('rejects non-admin users', async () => {
    const useCase = new UpdateCustomerUseCase(makeRepository());

    await expect(
      useCase.execute('customer-1', {}, { role: user_role.USER } as any),
    ).rejects.toThrow('You do not have permission to access this resource');
  });

  it('rejects missing customers', async () => {
    const useCase = new UpdateCustomerUseCase(
      makeRepository({ findByIdWithUser: jest.fn().mockResolvedValue(null) }),
    );

    await expect(useCase.execute('customer-1', {}, admin)).rejects.toThrow(
      'Customer not found',
    );
  });

  it('rejects unique field conflicts against other customers', async () => {
    const repository = makeRepository({
      findCustomerConflict: jest.fn().mockResolvedValue({ id: 'customer-2' }),
    });
    const useCase = new UpdateCustomerUseCase(repository);

    await expect(
      useCase.execute('customer-1', { email: 'new@example.com' }, admin),
    ).rejects.toThrow('Email, username, or phone already exists');

    expect(repository.findCustomerConflict).toHaveBeenCalledWith('customer-1', [
      { email: 'new@example.com' },
    ]);
  });

  it('rejects unique field conflicts against other users', async () => {
    const repository = makeRepository({
      findUserConflict: jest.fn().mockResolvedValue({ id: 'user-2' }),
    });
    const useCase = new UpdateCustomerUseCase(repository);

    await expect(
      useCase.execute('customer-1', { username: 'newname' }, admin),
    ).rejects.toThrow('Email, username, or phone already exists');
  });

  it('rejects enabling loyalty for guest customers', async () => {
    const useCase = new UpdateCustomerUseCase(
      makeRepository({
        findByIdWithUser: jest
          .fn()
          .mockResolvedValue(makeCustomer({ user_id: null, user: null })),
      }),
    );

    await expect(
      useCase.execute('customer-1', { loyalty_enabled: true }, admin),
    ).rejects.toThrow(
      'Loyalty points can only be enabled for registered customers',
    );
  });

  it('updates customer when validations pass', async () => {
    const repository = makeRepository();
    const useCase = new UpdateCustomerUseCase(repository);
    const dto = { email: 'new@example.com', full_name: 'New Name' };

    await expect(useCase.execute('customer-1', dto, admin)).resolves.toEqual({
      id: 'customer-1',
    });
    expect(repository.updateCustomerAndUser).toHaveBeenCalledWith(
      'customer-1',
      expect.objectContaining({ id: 'customer-1' }),
      dto,
    );
  });
});

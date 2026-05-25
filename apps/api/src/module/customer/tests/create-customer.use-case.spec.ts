import { customer_tier } from '@prisma/client';
import { CreateCustomerUseCase } from '../use-cases/create-customer.use-case';

const dto = {
  email: 'a@example.com',
  password: 'password123',
  confirmPassword: 'password123',
  username: 'alice',
  full_name: 'Alice',
  phone: '012345',
  avatar_url: '',
  customer_tier: customer_tier.MEMBER,
  loyalty_enabled: true,
};

function makeRepository(overrides: Record<string, unknown> = {}) {
  return {
    findUserByUniqueIdentity: jest.fn().mockResolvedValue(null),
    createCustomerWithUser: jest.fn().mockResolvedValue({ id: 'customer-1' }),
    ...overrides,
  } as any;
}

function makeBcryptService() {
  return {
    hashPassword: jest.fn().mockResolvedValue('hashed-password'),
  } as any;
}

describe('CreateCustomerUseCase', () => {
  it('rejects duplicate user identity', async () => {
    const repository = makeRepository({
      findUserByUniqueIdentity: jest.fn().mockResolvedValue({ id: 'user-1' }),
    });
    const useCase = new CreateCustomerUseCase(repository, makeBcryptService());

    await expect(useCase.execute(dto)).rejects.toThrow(
      'Email, username, or phone already exists',
    );
    expect(repository.createCustomerWithUser).not.toHaveBeenCalled();
  });

  it('hashes password and creates customer with user', async () => {
    const repository = makeRepository();
    const bcryptService = makeBcryptService();
    const useCase = new CreateCustomerUseCase(repository, bcryptService);

    await expect(useCase.execute(dto)).resolves.toEqual({ id: 'customer-1' });

    expect(bcryptService.hashPassword).toHaveBeenCalledWith('password123');
    expect(repository.createCustomerWithUser).toHaveBeenCalledWith(
      dto,
      'hashed-password',
    );
  });
});

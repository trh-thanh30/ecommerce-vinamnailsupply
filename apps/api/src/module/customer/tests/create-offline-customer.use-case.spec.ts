import { customer_tier } from '@prisma/client';
import { CreateOfflineCustomerUseCase } from '../use-cases/create-offline-customer.use-case';
import { BadRequestError, ConflictError } from 'app/common/response';

const mockDto = {
  email: 'offline@example.com',
  full_name: 'Offline Customer',
  phone: '0987654321',
  address: '123 Main St',
  address_line2: '',
  city: 'London',
  state: 'England',
  country: 'United Kingdom',
  postcode: 'EC1A 1BB',
  shipping_address: '',
  customer_tier: customer_tier.MEMBER,
};

function makeRepository(overrides: Record<string, any> = {}) {
  return {
    findCustomerByEmailOrPhone: jest.fn().mockResolvedValue(null),
    findUserByEmailOrPhone: jest.fn().mockResolvedValue(null),
    createOfflineCustomer: jest.fn().mockResolvedValue({ id: 'customer-1' }),
    ...overrides,
  } as any;
}

describe('CreateOfflineCustomerUseCase', () => {
  it('should successfully create an offline customer when email and phone are unique', async () => {
    const repository = makeRepository();
    const useCase = new CreateOfflineCustomerUseCase(repository);

    const result = await useCase.execute(mockDto);

    expect(result).toEqual({ id: 'customer-1' });
    expect(repository.findCustomerByEmailOrPhone).toHaveBeenCalledWith(
      mockDto.email,
      mockDto.phone,
    );
    expect(repository.findUserByEmailOrPhone).toHaveBeenCalledWith(
      mockDto.email,
      mockDto.phone,
    );
    expect(repository.createOfflineCustomer).toHaveBeenCalledWith(mockDto);
  });

  it('should successfully create an offline customer when email and phone are not provided (undefined/null)', async () => {
    const repository = makeRepository();
    const useCase = new CreateOfflineCustomerUseCase(repository);

    const sparseDto = {
      ...mockDto,
      email: undefined,
      phone: undefined,
    };

    const result = await useCase.execute(sparseDto);

    expect(result).toEqual({ id: 'customer-1' });
    expect(repository.findCustomerByEmailOrPhone).toHaveBeenCalledWith(
      undefined,
      undefined,
    );
    expect(repository.findUserByEmailOrPhone).toHaveBeenCalledWith(
      undefined,
      undefined,
    );
    expect(repository.createOfflineCustomer).toHaveBeenCalledWith(sparseDto);
  });

  it('should successfully create an offline customer without an address', async () => {
    const repository = makeRepository();
    const useCase = new CreateOfflineCustomerUseCase(repository);
    const walkInDto = {
      full_name: 'Walk In Customer',
      customer_tier: customer_tier.MEMBER,
    };

    const result = await useCase.execute(walkInDto);

    expect(result).toEqual({ id: 'customer-1' });
    expect(repository.createOfflineCustomer).toHaveBeenCalledWith(walkInDto);
  });

  it('should ignore a default country when no address core fields are provided', async () => {
    const repository = makeRepository();
    const useCase = new CreateOfflineCustomerUseCase(repository);
    const walkInDto = {
      full_name: 'Walk In Customer',
      country: 'United Kingdom',
      customer_tier: customer_tier.MEMBER,
    };

    const result = await useCase.execute(walkInDto);

    expect(result).toEqual({ id: 'customer-1' });
    expect(repository.createOfflineCustomer).toHaveBeenCalledWith(walkInDto);
  });

  it('should still reject partial address data when only city is provided', async () => {
    const repository = makeRepository();
    const useCase = new CreateOfflineCustomerUseCase(repository);

    await expect(
      useCase.execute({
        full_name: 'Walk In Customer',
        city: 'London',
        country: 'United Kingdom',
        customer_tier: customer_tier.MEMBER,
      }),
    ).rejects.toBeInstanceOf(BadRequestError);
    expect(repository.createOfflineCustomer).not.toHaveBeenCalled();
  });

  it('should reject partial address data', async () => {
    const repository = makeRepository();
    const useCase = new CreateOfflineCustomerUseCase(repository);

    await expect(
      useCase.execute({
        full_name: 'Walk In Customer',
        address: '123 Main St',
        customer_tier: customer_tier.MEMBER,
      }),
    ).rejects.toBeInstanceOf(BadRequestError);
    expect(repository.createOfflineCustomer).not.toHaveBeenCalled();
  });

  it('should throw ConflictError if email or phone already belongs to a customer', async () => {
    const repository = makeRepository({
      findCustomerByEmailOrPhone: jest
        .fn()
        .mockResolvedValue({ id: 'existing-customer-id' }),
    });
    const useCase = new CreateOfflineCustomerUseCase(repository);

    await expect(useCase.execute(mockDto)).rejects.toThrow(ConflictError);
    expect(repository.createOfflineCustomer).not.toHaveBeenCalled();
  });

  it('should throw ConflictError if email or phone already belongs to a user', async () => {
    const repository = makeRepository({
      findUserByEmailOrPhone: jest
        .fn()
        .mockResolvedValue({ id: 'existing-user-id' }),
    });
    const useCase = new CreateOfflineCustomerUseCase(repository);

    await expect(useCase.execute(mockDto)).rejects.toThrow(ConflictError);
    expect(repository.createOfflineCustomer).not.toHaveBeenCalled();
  });
});

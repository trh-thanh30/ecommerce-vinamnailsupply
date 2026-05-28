import { CreateShippingSettingUseCase } from '../use-cases/create-shipping-setting.use-case';
import { DeleteShippingSettingUseCase } from '../use-cases/delete-shipping-setting.use-case';
import { GetDefaultShippingSettingUseCase } from '../use-cases/get-default-shipping-setting.use-case';
import { SetDefaultShippingSettingUseCase } from '../use-cases/set-default-shipping-setting.use-case';
import { UpdateShippingSettingUseCase } from '../use-cases/update-shipping-setting.use-case';

function makeRepository(overrides: Record<string, unknown> = {}) {
  return {
    transaction: jest.fn((fn) => fn({ tx: true })),
    count: jest.fn().mockResolvedValue(1),
    unsetDefaults: jest.fn().mockResolvedValue({}),
    create: jest.fn().mockResolvedValue({ id: 'setting-1' }),
    findById: jest
      .fn()
      .mockResolvedValue({ id: 'setting-1', is_default: false }),
    update: jest.fn().mockResolvedValue({ id: 'setting-1', is_default: false }),
    findDefault: jest.fn().mockResolvedValue({ id: 'setting-1' }),
    setDefault: jest
      .fn()
      .mockResolvedValue({ id: 'setting-1', is_default: true }),
    findFirst: jest.fn().mockResolvedValue({ id: 'setting-2' }),
    remove: jest.fn().mockResolvedValue({}),
    ...overrides,
  } as any;
}

describe('shipping setting use cases', () => {
  it('creates first setting as default and unsets existing defaults', async () => {
    const repository = makeRepository({
      count: jest.fn().mockResolvedValue(0),
    });
    const useCase = new CreateShippingSettingUseCase(repository);

    await useCase.execute({ name: 'Standard' } as any);

    expect(repository.unsetDefaults).toHaveBeenCalledWith({ tx: true });
    expect(repository.create).toHaveBeenCalledWith(
      { name: 'Standard', is_default: true },
      { tx: true },
    );
  });

  it('unsets defaults when creating an explicitly default setting', async () => {
    const repository = makeRepository();
    const useCase = new CreateShippingSettingUseCase(repository);

    await useCase.execute({ name: 'Express', is_default: true } as any);

    expect(repository.unsetDefaults).toHaveBeenCalledWith({ tx: true });
    expect(repository.create).toHaveBeenCalledWith(
      { name: 'Express', is_default: true },
      { tx: true },
    );
  });

  it('updates setting and ensures a default remains', async () => {
    const repository = makeRepository({
      findDefault: jest.fn().mockResolvedValue(null),
      update: jest.fn().mockResolvedValue({ id: 'setting-1' }),
    });
    const useCase = new UpdateShippingSettingUseCase(repository);

    await expect(
      useCase.execute('setting-1', { name: 'Updated' } as any),
    ).resolves.toEqual({ id: 'setting-1', is_default: true });

    expect(repository.findById).toHaveBeenCalledWith('setting-1', { tx: true });
    expect(repository.setDefault).toHaveBeenCalledWith('setting-1', {
      tx: true,
    });
  });

  it('sets a setting as default by unsetting current defaults first', async () => {
    const repository = makeRepository();
    const useCase = new SetDefaultShippingSettingUseCase(repository);

    await useCase.execute('setting-1');

    expect(repository.findById).toHaveBeenCalledWith('setting-1', { tx: true });
    expect(repository.unsetDefaults).toHaveBeenCalledWith({ tx: true });
    expect(repository.setDefault).toHaveBeenCalledWith('setting-1', {
      tx: true,
    });
  });

  it('returns current default, promotes first setting, or creates fallback default', async () => {
    await expect(
      new GetDefaultShippingSettingUseCase(makeRepository()).execute(),
    ).resolves.toEqual({ id: 'setting-1' });

    const promoteRepository = makeRepository({
      findDefault: jest.fn().mockResolvedValue(null),
      findFirst: jest.fn().mockResolvedValue({ id: 'setting-2' }),
    });
    await new GetDefaultShippingSettingUseCase(promoteRepository).execute();
    expect(promoteRepository.setDefault).toHaveBeenCalledWith('setting-2', {
      tx: true,
    });

    const createRepository = makeRepository({
      findDefault: jest.fn().mockResolvedValue(null),
      findFirst: jest.fn().mockResolvedValue(null),
    });
    await new GetDefaultShippingSettingUseCase(createRepository).execute();
    expect(createRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Default free shipping',
        is_default: true,
      }),
      { tx: true },
    );
  });

  it('prevents deleting the last setting and promotes next default after deleting default', async () => {
    await expect(
      new DeleteShippingSettingUseCase(
        makeRepository({ count: jest.fn().mockResolvedValue(1) }),
      ).execute('setting-1'),
    ).rejects.toThrow('At least one shipping setting must remain');

    const repository = makeRepository({
      findById: jest
        .fn()
        .mockResolvedValue({ id: 'setting-1', is_default: true }),
      count: jest.fn().mockResolvedValue(2),
      findFirst: jest.fn().mockResolvedValue({ id: 'setting-2' }),
    });
    await expect(
      new DeleteShippingSettingUseCase(repository).execute('setting-1'),
    ).resolves.toEqual({ success: true });

    expect(repository.remove).toHaveBeenCalledWith('setting-1', { tx: true });
    expect(repository.setDefault).toHaveBeenCalledWith('setting-2', {
      tx: true,
    });
  });
});

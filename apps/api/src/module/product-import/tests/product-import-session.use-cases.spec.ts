import { DeleteProductImportSessionUseCase } from '../use-cases/delete-product-import-session.use-case';
import { GetProductImportSessionUseCase } from '../use-cases/get-product-import-session.use-case';

describe('Product import session use cases', () => {
  it('gets a session from the repository', async () => {
    const session = { id: 'session-id', status: 'ready' };
    const repository = {
      getSession: jest.fn().mockResolvedValue(session),
    };
    const useCase = new GetProductImportSessionUseCase(repository as any);

    await expect(useCase.execute('session-id')).resolves.toBe(session);
    expect(repository.getSession).toHaveBeenCalledWith('session-id');
  });

  it('deletes a session through the repository', async () => {
    const repository = {
      deleteSession: jest.fn().mockResolvedValue(undefined),
    };
    const useCase = new DeleteProductImportSessionUseCase(repository as any);

    await expect(useCase.execute('session-id')).resolves.toBeUndefined();
    expect(repository.deleteSession).toHaveBeenCalledWith('session-id');
  });
});

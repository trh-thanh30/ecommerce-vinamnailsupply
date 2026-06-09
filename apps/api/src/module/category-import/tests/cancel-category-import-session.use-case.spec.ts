import { CancelCategoryImportSessionUseCase } from '../use-cases/cancel-category-import-session.use-case';

function session(overrides: Record<string, unknown> = {}) {
  return {
    id: 'session-id',
    status: 'committing',
    progress: 50,
    items: [],
    ...overrides,
  };
}

describe('CancelCategoryImportSessionUseCase', () => {
  function buildUseCase(currentSession = session(), mockJobState = 'waiting') {
    const repository = {
      getSession: jest.fn().mockResolvedValue(currentSession),
      saveSession: jest.fn().mockResolvedValue(undefined),
    };
    const job = {
      getState: jest.fn().mockResolvedValue(mockJobState),
      remove: jest.fn().mockResolvedValue(undefined),
    };
    const queue = {
      getJob: jest.fn().mockResolvedValue(job),
    };

    return {
      useCase: new CancelCategoryImportSessionUseCase(
        repository as any,
        queue as any,
      ),
      repository,
      queue,
      job,
    };
  }

  it('cancels a running/queued import session and removes the queued job', async () => {
    const { useCase, repository, job } = buildUseCase();

    const result = await useCase.execute('session-id');

    expect(repository.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'cancelled',
        error: 'Import cancelled by user',
      }),
    );
    expect(job.remove).toHaveBeenCalled();
    expect(result.status).toBe('cancelled');
  });

  it('does not remove the job from queue if it is already active', async () => {
    const { useCase, repository, job } = buildUseCase(session(), 'active');

    const result = await useCase.execute('session-id');

    expect(repository.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'cancelled',
        error: 'Import cancelled by user',
      }),
    );
    expect(job.remove).not.toHaveBeenCalled();
    expect(result.status).toBe('cancelled');
  });

  it('returns early and does not mutate session if it is already committed', async () => {
    const { useCase, repository } = buildUseCase(
      session({ status: 'committed' }),
    );

    const result = await useCase.execute('session-id');

    expect(repository.saveSession).not.toHaveBeenCalled();
    expect(result.status).toBe('committed');
  });

  it('returns early and does not mutate session if it is already cancelled', async () => {
    const { useCase, repository } = buildUseCase(
      session({ status: 'cancelled' }),
    );

    const result = await useCase.execute('session-id');

    expect(repository.saveSession).not.toHaveBeenCalled();
    expect(result.status).toBe('cancelled');
  });
});

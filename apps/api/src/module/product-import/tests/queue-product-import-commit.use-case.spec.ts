import { BadRequestException } from '@nestjs/common';
import { QueueProductImportCommitUseCase } from '../use-cases/queue-product-import-commit.use-case';

function session(overrides: Record<string, unknown> = {}) {
  return {
    id: 'session-id',
    status: 'ready',
    progress: 100,
    items: [
      {
        key: 'item-1',
        status: 'valid',
        selected: true,
      },
    ],
    ...overrides,
  };
}

describe('QueueProductImportCommitUseCase', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  function buildUseCase(currentSession = session()) {
    const repository = {
      getSession: jest.fn().mockResolvedValue(currentSession),
      saveSession: jest.fn().mockResolvedValue(undefined),
    };
    const queue = {
      add: jest.fn().mockResolvedValue(undefined),
    };

    return {
      useCase: new QueueProductImportCommitUseCase(
        repository as any,
        queue as any,
      ),
      repository,
      queue,
    };
  }

  it('rejects sessions that are not ready', async () => {
    const { useCase } = buildUseCase(session({ status: 'processing' }));

    await expect(
      useCase.execute('session-id', {
        selected_item_keys: ['item-1'],
        create_missing_brand: true,
        create_missing_category: true,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects when no selected valid items exist', async () => {
    const { useCase } = buildUseCase(
      session({
        items: [{ key: 'item-1', status: 'error', selected: true }],
      }),
    );

    await expect(
      useCase.execute('session-id', {
        selected_item_keys: ['item-1'],
        create_missing_brand: true,
        create_missing_category: true,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('marks the session committing and enqueues a commit job', async () => {
    const { useCase, repository, queue } = buildUseCase();
    jest.useFakeTimers().setSystemTime(new Date('2026-06-04T10:00:00.000Z'));

    const result = await useCase.execute('session-id', {
      selected_item_keys: ['item-1'],
      mode: 'upsert',
      create_missing_brand: true,
      create_missing_category: false,
      default_tax_category_id: 'tax-id',
    });

    const commitOptions = {
      selected_item_keys: ['item-1'],
      mode: 'upsert',
      create_missing_brand: true,
      create_missing_category: false,
      replace_catalog: false,
      default_tax_category_id: 'tax-id',
      commit_started_at: '2026-06-04T10:00:00.000Z',
    };
    expect(repository.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'committing',
        progress: 0,
        error: undefined,
        commit_options: commitOptions,
        commit_result: undefined,
        commit_started_at: '2026-06-04T10:00:00.000Z',
        updated_at: '2026-06-04T10:00:00.000Z',
      }),
    );
    expect(queue.add).toHaveBeenCalledWith(
      'commit',
      {
        type: 'commit',
        sessionId: 'session-id',
        dto: commitOptions,
      },
      { jobId: 'product-import:commit:session-id' },
    );
    expect(result).toMatchObject({
      status: 'committing',
      commit_options: commitOptions,
      commit_started_at: '2026-06-04T10:00:00.000Z',
    });
  });
});

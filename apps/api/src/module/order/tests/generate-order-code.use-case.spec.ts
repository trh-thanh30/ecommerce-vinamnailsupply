import type { Prisma } from '@prisma/client';
import { GenerateOrderCodeUseCase } from '../use-cases/gen-code.usecase';

describe('GenerateOrderCodeUseCase', () => {
  const tx = {} as Prisma.TransactionClient;

  function buildUseCase(numbers: number[]) {
    const repository = {
      acquireOrderCodeAllocationLock: jest.fn().mockResolvedValue(undefined),
      findSmallestAvailableOrderNumbers: jest.fn().mockResolvedValue(numbers),
    };

    return {
      repository,
      useCase: new GenerateOrderCodeUseCase(repository as never),
    };
  }

  it('returns the smallest available number padded to six digits', async () => {
    const { repository, useCase } = buildUseCase([3]);

    await expect(useCase.generateOrderCode(tx)).resolves.toBe('ORD000003');
    expect(repository.acquireOrderCodeAllocationLock).toHaveBeenCalledWith(tx);
    expect(repository.findSmallestAvailableOrderNumbers).toHaveBeenCalledWith(
      'ORD',
      1,
      tx,
    );
    expect(
      repository.acquireOrderCodeAllocationLock.mock.invocationCallOrder[0],
    ).toBeLessThan(
      repository.findSmallestAvailableOrderNumbers.mock.invocationCallOrder[0],
    );
  });

  it('supports order numbers greater than nine', async () => {
    const { useCase } = buildUseCase([10]);

    await expect(useCase.generateOrderCode(tx)).resolves.toBe('ORD000010');
  });

  it('allocates a batch of missing numbers in ascending order', async () => {
    const { useCase } = buildUseCase([2, 4, 7]);

    await expect(useCase.generateOrderCodeBatch(3, tx)).resolves.toEqual([
      'ORD000002',
      'ORD000004',
      'ORD000007',
    ]);
  });

  it.each([0, -1, 1.5])('rejects invalid batch size %s', async (count) => {
    const { useCase } = buildUseCase([]);

    await expect(useCase.generateOrderCodeBatch(count, tx)).rejects.toThrow(
      'Order code batch size must be a positive integer',
    );
  });
});

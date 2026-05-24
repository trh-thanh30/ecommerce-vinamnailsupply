import { GenerateOrderRefundUseCase } from '../use-cases/generate-order-refund.usecase';

describe('GenerateOrderRefundUseCase', () => {
  it('starts at ORF000001 when no prior refund code exists', async () => {
    const repository = {
      findLastOrderRefundCode: jest.fn().mockResolvedValue(null),
    };
    const useCase = new GenerateOrderRefundUseCase(repository as any);

    await expect(useCase.generateOrderRefundCode()).resolves.toBe('ORF000001');
    expect(repository.findLastOrderRefundCode).toHaveBeenCalledWith('ORF');
  });

  it('generates a sequential batch after the last refund code', async () => {
    const repository = {
      findLastOrderRefundCode: jest
        .fn()
        .mockResolvedValue({ order_refund_code: 'ORF000099' }),
    };
    const useCase = new GenerateOrderRefundUseCase(repository as any);

    await expect(useCase.generateOrderRefundCodeBatch(3)).resolves.toEqual([
      'ORF000100',
      'ORF000101',
      'ORF000102',
    ]);
  });
});

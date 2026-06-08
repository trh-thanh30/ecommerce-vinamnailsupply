import { GenerateManualOrderCodeUseCase } from '../use-cases/generate-manual-order-code.use-case';

describe('GenerateManualOrderCodeUseCase', () => {
  it('starts a sequence when no previous code exists', async () => {
    const repository = { findLastCode: jest.fn().mockResolvedValue(null) };

    await expect(
      new GenerateManualOrderCodeUseCase(repository as any).execute(
        'manual_order_code',
        'MO',
      ),
    ).resolves.toBe('MO000001');
  });

  it('increments the latest matching code', async () => {
    const repository = {
      findLastCode: jest
        .fn()
        .mockResolvedValue({ invoice_number: 'INV000041' }),
    };

    await expect(
      new GenerateManualOrderCodeUseCase(repository as any).execute(
        'invoice_number',
        'INV',
      ),
    ).resolves.toBe('INV000042');
  });
});

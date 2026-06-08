import { ConflictError } from 'app/common/response';
import { AssertUniqueManualInvoiceNumberUseCase } from '../use-cases/assert-unique-manual-invoice-number.use-case';

describe('AssertUniqueManualInvoiceNumberUseCase', () => {
  it('passes when the invoice number is unused', async () => {
    const repository = { findInvoiceNumber: jest.fn().mockResolvedValue(null) };

    await expect(
      new AssertUniqueManualInvoiceNumberUseCase(repository as any).execute(
        'INV000001',
      ),
    ).resolves.toBeUndefined();
  });

  it('throws conflict when the invoice number is already used', async () => {
    const repository = {
      findInvoiceNumber: jest.fn().mockResolvedValue({ id: 'order-1' }),
    };

    await expect(
      new AssertUniqueManualInvoiceNumberUseCase(repository as any).execute(
        'INV000001',
        'other-order',
      ),
    ).rejects.toBeInstanceOf(ConflictError);
  });
});

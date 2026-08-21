import { INVOICE_STATUS } from '../helpers/invoice-lifecycle';
import { ListAdminOrdersUseCase } from '../use-cases/list-admin-orders.use-case';

describe('ListAdminOrdersUseCase filters', () => {
  const query = {
    where: {},
    skip: 0,
    take: 10,
    orderBy: [{ created_at: 'desc' as const }],
  };

  it('filters and marks orders whose invoice has not been issued', async () => {
    const repository = {
      list: jest
        .fn()
        .mockResolvedValue([[{ id: 'order-id', invoice_number: null }], 1]),
    };
    const useCase = new ListAdminOrdersUseCase(repository as never);

    const result = await useCase.execute({
      ...query,
      where: { invoiceStatus: INVOICE_STATUS.NOT_ISSUED },
    });

    expect(repository.list).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          AND: [
            {
              OR: [{ invoice_number: null }, { invoice_number: '' }],
            },
          ],
        },
      }),
    );
    expect(result.data[0]).toEqual(
      expect.objectContaining({ invoice_status: INVOICE_STATUS.NOT_ISSUED }),
    );
  });

  it('filters issued invoices by a non-null invoice number', async () => {
    const repository = {
      list: jest
        .fn()
        .mockResolvedValue([
          [{ id: 'order-id', invoice_number: 'INV000001' }],
          1,
        ]),
    };
    const useCase = new ListAdminOrdersUseCase(repository as never);

    const result = await useCase.execute({
      ...query,
      where: { invoiceStatus: INVOICE_STATUS.ISSUED },
    });

    expect(repository.list).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          AND: [
            {
              AND: [
                { invoice_number: { not: null } },
                { invoice_number: { not: '' } },
              ],
            },
          ],
        },
      }),
    );
    expect(result.data[0]).toEqual(
      expect.objectContaining({ invoice_status: INVOICE_STATUS.ISSUED }),
    );
  });

  it.each(['ORD', 'INV'] as const)(
    'filters orders whose order code starts with %s',
    async (orderCodePrefix) => {
      const repository = {
        list: jest.fn().mockResolvedValue([[], 0]),
      };
      const useCase = new ListAdminOrdersUseCase(repository as never);

      await useCase.execute({
        ...query,
        where: { orderCodePrefix },
      });

      expect(repository.list).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            order_code: { startsWith: orderCodePrefix },
          },
        }),
      );
    },
  );
});

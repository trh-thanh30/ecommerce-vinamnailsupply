import { Prisma, manual_order_status } from '@prisma/client';
import { GetManualOrderStatsUseCase } from '../use-cases/get-manual-order-stats.use-case';

describe('GetManualOrderStatsUseCase', () => {
  it('returns empty stats when no manual orders exist', async () => {
    const repository = {
      groupStats: jest.fn().mockResolvedValue([]),
    };

    const result = await new GetManualOrderStatsUseCase(
      repository as any,
    ).execute();

    expect(repository.groupStats).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      total: 0,
      total_amount: 0,
      draft: 0,
      draft_amount: 0,
      submitted: 0,
      submitted_amount: 0,
      void: 0,
      void_amount: 0,
    });
  });

  it('groups count and amount by manual order status', async () => {
    const repository = {
      groupStats: jest.fn().mockResolvedValue([
        {
          status: manual_order_status.DRAFT,
          _count: { id: 2 },
          _sum: { total_amount: new Prisma.Decimal(30) },
        },
        {
          status: manual_order_status.SUBMITTED,
          _count: { id: 3 },
          _sum: { total_amount: new Prisma.Decimal(90) },
        },
        {
          status: manual_order_status.VOID,
          _count: { id: 1 },
          _sum: { total_amount: new Prisma.Decimal(12) },
        },
      ]),
    };

    const result = await new GetManualOrderStatsUseCase(
      repository as any,
    ).execute();

    expect(result).toEqual({
      total: 6,
      total_amount: 132,
      draft: 2,
      draft_amount: 30,
      submitted: 3,
      submitted_amount: 90,
      void: 1,
      void_amount: 12,
    });
  });
});

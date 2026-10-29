import { order_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { Test } from '@nestjs/testing';
import { DashboardService } from './dashboard.service';
import type { DashboardPeriod } from './dashboard.type';

async function createService(current = 0, previous = 0) {
  const aggregate = jest
    .fn()
    .mockResolvedValueOnce({
      _sum: { total_amount: current },
      _count: { id: current },
    })
    .mockResolvedValueOnce({
      _sum: { total_amount: previous },
      _count: { id: previous },
    });
  const testingModule = await Test.createTestingModule({
    providers: [
      DashboardService,
      {
        provide: PrismaService,
        useValue: {
          order: { aggregate },
          customer: { count: jest.fn().mockResolvedValue(0) },
          product: { count: jest.fn().mockResolvedValue(0) },
        },
      },
    ],
  }).compile();
  return testingModule.get(DashboardService);
}

describe('dashboard KPI scope', () => {
  afterEach(() => jest.useRealTimers());

  it.each([
    { current: 66, previous: 1, trend: 'up', trendValue: '6500.0%' },
    { current: 0, previous: 1, trend: 'down', trendValue: '100.0%' },
    { current: 2, previous: 0, trend: 'new', trendValue: 'New activity' },
    { current: 0, previous: 0, trend: 'flat', trendValue: 'No change' },
    { current: 4, previous: 4, trend: 'flat', trendValue: 'No change' },
  ])(
    'reports $trendValue for $previous → $current',
    async ({ current, previous, trend, trendValue }) => {
      const service = await createService(current, previous);
      const result = await service.getStats();
      expect(result.stats[0]).toMatchObject({
        value: current,
        previousValue: previous,
        trend,
        trendValue,
      });
    },
  );

  it.each<{
    period: DashboardPeriod;
    instant: string;
    from: string;
    previousFrom: string;
    previousTo: string;
  }>([
    {
      period: 'day',
      instant: '2026-07-15T13:00:00Z',
      from: '2026-07-14T23:00:00.000Z',
      previousFrom: '2026-07-13T23:00:00.000Z',
      previousTo: '2026-07-14T13:00:00.000Z',
    },
    {
      period: 'month',
      instant: '2026-10-15T13:00:00Z',
      from: '2026-09-30T23:00:00.000Z',
      previousFrom: '2026-08-31T23:00:00.000Z',
      previousTo: '2026-09-15T13:00:00.000Z',
    },
    {
      period: 'month',
      instant: '2026-03-31T13:00:00Z',
      from: '2026-03-01T00:00:00.000Z',
      previousFrom: '2026-02-01T00:00:00.000Z',
      previousTo: '2026-02-28T14:00:00.000Z',
    },
    {
      period: 'day',
      instant: '2026-03-29T13:00:00Z',
      from: '2026-03-29T00:00:00.000Z',
      previousFrom: '2026-03-28T00:00:00.000Z',
      previousTo: '2026-03-28T14:00:00.000Z',
    },
  ])(
    'compares $period at $instant using store-local boundaries',
    async ({ period, instant, from, previousFrom, previousTo }) => {
      jest.useFakeTimers().setSystemTime(new Date(instant));
      const service = await createService();
      const result = await service.getStats(period);
      expect(result.range).toMatchObject({
        from,
        to: new Date(instant).toISOString(),
        previousFrom,
        previousTo,
      });
    },
  );

  it('defaults to this month, queries the same period last month and includes previous values', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-07-15T13:00:00Z'));
    const aggregate = jest
      .fn()
      .mockResolvedValueOnce({
        _sum: { total_amount: 660 },
        _count: { id: 66 },
      })
      .mockResolvedValueOnce({ _sum: { total_amount: 10 }, _count: { id: 1 } });
    const customerCount = jest
      .fn()
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(0);
    const productCount = jest
      .fn()
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(1);
    const prisma = {
      order: { aggregate },
      customer: { count: customerCount },
      product: { count: productCount },
    };

    const testingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    const result = await testingModule.get(DashboardService).getStats();

    expect(result.period).toBe('month');
    expect(result.range.from).toBe('2026-06-30T23:00:00.000Z');
    expect(result.range.previousTo).toBe('2026-06-15T13:00:00.000Z');
    expect(aggregate).toHaveBeenNthCalledWith(2, {
      where: {
        created_at: {
          gte: new Date('2026-05-31T23:00:00.000Z'),
          lt: new Date('2026-06-15T13:00:00.000Z'),
        },
        status: { not: order_status.CANCELLED },
      },
      _sum: { total_amount: true },
      _count: { id: true },
    });
    expect(result.stats[0]).toMatchObject({
      title: 'Order value',
      value: 660,
      previousValue: 10,
      trendValue: '6500.0%',
      trendLabel: 'vs same period last month',
    });
    expect(result.stats[2]).toMatchObject({
      trend: 'new',
      trendValue: 'New activity',
    });
    expect(result.stats[3]).toMatchObject({
      trend: 'down',
      trendValue: '100.0%',
    });
  });
});

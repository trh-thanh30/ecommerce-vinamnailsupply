import { Prisma, review_report_status, user_role } from '@prisma/client';
import { CreateReviewReportUseCase } from '../use-cases/create-review-report.use-case';
import { GetReviewReportUseCase } from '../use-cases/get-review-report.use-case';
import { ListReviewReportsUseCase } from '../use-cases/list-review-reports.use-case';
import { ResolveReviewReportUseCase } from '../use-cases/resolve-review-report.use-case';

const reporter = {
  id: 'user-reporter',
  email: 'reporter@example.com',
  role: user_role.CUSTOMER,
} as any;

function reviewContext(overrides: Record<string, unknown> = {}) {
  return {
    id: 'review-1',
    title: 'Bad content',
    product_id: 'product-1',
    customer_id: 'customer-author',
    product: { id: 'product-1', name: 'Product', slug: 'product' },
    customer: {
      id: 'customer-author',
      user_id: 'user-author',
      username: 'author',
    },
    ...overrides,
  };
}

describe('review report use cases', () => {
  it('creates report and admin notification', async () => {
    const repository = {
      findReviewContext: jest.fn().mockResolvedValue(reviewContext()),
      create: jest.fn().mockResolvedValue({ id: 'report-1' }),
    } as any;
    const notifications = {
      execute: jest.fn().mockResolvedValue({ id: 'notification-1' }),
    } as any;
    const useCase = new CreateReviewReportUseCase(repository, notifications);

    await expect(
      useCase.execute('review-1', reporter, {
        reason: 'ABUSE',
        description: 'Spam',
      } as any),
    ).resolves.toEqual({
      reported: true,
      report: { id: 'report-1' },
      notification_id: 'notification-1',
    });

    expect(repository.create).toHaveBeenCalledWith({
      review_id: 'review-1',
      reporter_user_id: 'user-reporter',
      reason: 'ABUSE',
      description: 'Spam',
    });
    expect(notifications.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Review reported',
        type: 'REVIEW_REPORTED',
        target_roles: [user_role.ADMIN],
        metadata: expect.objectContaining({
          review_report_id: 'report-1',
          review_id: 'review-1',
          reporter_user_id: 'user-reporter',
          reason: 'ABUSE',
        }),
      }),
    );
  });

  it('rejects unknown review, own review, and duplicate pending report', async () => {
    await expect(
      new CreateReviewReportUseCase(
        { findReviewContext: jest.fn().mockResolvedValue(null) } as any,
        {} as any,
      ).execute('review-1', reporter, { reason: 'ABUSE' } as any),
    ).rejects.toThrow('Review not found');

    await expect(
      new CreateReviewReportUseCase(
        {
          findReviewContext: jest
            .fn()
            .mockResolvedValue(
              reviewContext({ customer: { user_id: reporter.id } }),
            ),
        } as any,
        {} as any,
      ).execute('review-1', reporter, { reason: 'ABUSE' } as any),
    ).rejects.toThrow('Cannot report your own review');

    const duplicateError = new Prisma.PrismaClientKnownRequestError(
      'duplicate',
      { code: 'P2002', clientVersion: 'test' },
    );
    await expect(
      new CreateReviewReportUseCase(
        {
          findReviewContext: jest.fn().mockResolvedValue(reviewContext()),
          create: jest.fn().mockRejectedValue(duplicateError),
        } as any,
        {} as any,
      ).execute('review-1', reporter, { reason: 'ABUSE' } as any),
    ).rejects.toThrow('Review already has a pending report');
  });

  it('gets report or throws when missing', async () => {
    await expect(
      new GetReviewReportUseCase({
        findById: jest.fn().mockResolvedValue({ id: 'report-1' }),
      } as any).execute('report-1'),
    ).resolves.toEqual({ id: 'report-1' });

    await expect(
      new GetReviewReportUseCase({
        findById: jest.fn().mockResolvedValue(null),
      } as any).execute('report-1'),
    ).rejects.toThrow('Review report not found');
  });

  it('lists reports with safe pagination and filters', async () => {
    const repository = {
      list: jest.fn().mockResolvedValue([[{ id: 'report-1' }], 12]),
    } as any;
    const useCase = new ListReviewReportsUseCase(repository);

    await expect(
      useCase.execute({
        page: 0,
        limit: 0,
        q: 'spam',
        status: review_report_status.PENDING,
        reason: 'ABUSE',
        review_id: 'review-1',
        product_id: 'product-1',
        reporter_user_id: 'user-reporter',
        sort_by: 'created_at',
        sort: 'desc',
      } as any),
    ).resolves.toEqual({
      items: [{ id: 'report-1' }],
      meta: { total: 12, page: 1, limit: 1, last_page: 12 },
    });

    expect(repository.list).toHaveBeenCalledWith({
      skip: 0,
      take: 1,
      filters: expect.objectContaining({
        q: 'spam',
        status: review_report_status.PENDING,
        reason: 'ABUSE',
      }),
    });
  });

  it('resolves only pending reports', async () => {
    const repository = {
      findById: jest.fn().mockResolvedValue({
        id: 'report-1',
        status: review_report_status.PENDING,
      }),
      update: jest.fn().mockResolvedValue({ id: 'report-1' }),
    } as any;
    const useCase = new ResolveReviewReportUseCase(repository);

    await useCase.execute(
      'report-1',
      { id: 'admin-1' },
      review_report_status.RESOLVED,
      { resolution_note: 'Handled' } as any,
    );

    expect(repository.update).toHaveBeenCalledWith(
      'report-1',
      expect.objectContaining({
        status: review_report_status.RESOLVED,
        resolved_by_id: 'admin-1',
        resolution_note: 'Handled',
      }),
    );

    await expect(
      new ResolveReviewReportUseCase({
        findById: jest.fn().mockResolvedValue(null),
      } as any).execute(
        'report-1',
        { id: 'admin-1' },
        review_report_status.RESOLVED,
        {} as any,
      ),
    ).rejects.toThrow('Review report not found');

    await expect(
      new ResolveReviewReportUseCase({
        findById: jest.fn().mockResolvedValue({
          id: 'report-1',
          status: review_report_status.RESOLVED,
        }),
      } as any).execute(
        'report-1',
        { id: 'admin-1' },
        review_report_status.DISMISSED,
        {} as any,
      ),
    ).rejects.toThrow('Review report already resolved');
  });
});

import { customer_tier, wholesale_application_status } from '@prisma/client';
import { CreateWholesaleApplicationUseCase } from '../use-cases/create-wholesale-application.use-case';
import { GetWholesaleApplicationUseCase } from '../use-cases/get-wholesale-application.use-case';
import { ListWholesaleApplicationsUseCase } from '../use-cases/list-wholesale-applications.use-case';
import { ReviewWholesaleApplicationUseCase } from '../use-cases/review-wholesale-application.use-case';

const dto = {
  full_name: 'Alice Buyer',
  email: 'alice@example.com',
  phone: '012345',
  postcode: 'SW1A 1AA',
  address: '1 Street',
  business_name: 'Alice Shop',
  message: 'Interested',
} as any;

const emailConfig = {
  adminUrl: 'https://admin.example.com',
} as any;

const reviewEmailService = { sendJob: jest.fn().mockResolvedValue(undefined) };
const reviewNotifications = { execute: jest.fn().mockResolvedValue(undefined) };

describe('wholesale application use cases', () => {
  it('creates application and triggers admin notification/email side effects', async () => {
    const repository = {
      findPendingByEmail: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: 'application-1' }),
    } as any;
    const notifications = { execute: jest.fn().mockResolvedValue({}) } as any;
    const emailService = { sendJob: jest.fn().mockResolvedValue({}) } as any;
    const adminRecipients = {
      resolve: jest.fn().mockResolvedValue([
        { id: 'admin-1', email: 'owner@example.com' },
        { id: 'admin-2', email: 'operations@example.com' },
      ]),
    } as any;
    const useCase = new CreateWholesaleApplicationUseCase(
      repository,
      notifications,
      emailService,
      adminRecipients,
      emailConfig,
    );

    await expect(
      useCase.execute(dto, { id: 'user-1' }, { id: 'customer-1' }),
    ).resolves.toEqual({ id: 'application-1' });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        customer_id: 'customer-1',
        email: 'alice@example.com',
        business_name: 'Alice Shop',
      }),
    );
    expect(notifications.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'New wholesale application',
        type: 'WHOLESALE_APPLICATION_CREATED',
        metadata: expect.objectContaining({
          wholesale_application_id: 'application-1',
          user_id: 'user-1',
          customer_id: 'customer-1',
        }),
      }),
    );
    expect(emailService.sendJob).toHaveBeenCalledTimes(2);
    expect(emailService.sendJob).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'owner@example.com',
        template: 'admin-wholesale-application',
        context: expect.objectContaining({
          applicationId: 'application-1',
          businessName: 'Alice Shop',
          adminApplicationUrl:
            'https://admin.example.com/wholesale-applications',
        }),
        idempotencyKey: 'admin-wholesale-application:application-1:admin-1',
      }),
    );
    expect(emailService.sendJob).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'operations@example.com',
        idempotencyKey: 'admin-wholesale-application:application-1:admin-2',
      }),
    );
  });

  it('rejects duplicate pending applications but ignores side-effect failures', async () => {
    await expect(
      new CreateWholesaleApplicationUseCase(
        {
          findPendingByEmail: jest.fn().mockResolvedValue({ id: 'existing' }),
        } as any,
        {} as any,
        {} as any,
        {} as any,
        emailConfig,
      ).execute(dto),
    ).rejects.toThrow(
      'A pending wholesale application already exists for this email',
    );

    await expect(
      new CreateWholesaleApplicationUseCase(
        {
          findPendingByEmail: jest.fn().mockResolvedValue(null),
          create: jest.fn().mockResolvedValue({ id: 'application-1' }),
        } as any,
        {
          execute: jest.fn().mockRejectedValue(new Error('notify failed')),
        } as any,
        {
          sendJob: jest.fn().mockRejectedValue(new Error('mail queue failed')),
        } as any,
        {
          resolve: jest
            .fn()
            .mockRejectedValue(new Error('admin lookup failed')),
        } as any,
        emailConfig,
      ).execute(dto),
    ).resolves.toEqual({ id: 'application-1' });
  });

  it('gets application or throws when missing', async () => {
    await expect(
      new GetWholesaleApplicationUseCase({
        findById: jest.fn().mockResolvedValue({ id: 'application-1' }),
      } as any).execute('application-1'),
    ).resolves.toEqual({ id: 'application-1' });

    await expect(
      new GetWholesaleApplicationUseCase({
        findById: jest.fn().mockResolvedValue(null),
      } as any).execute('application-1'),
    ).rejects.toThrow('Wholesale application not found');
  });

  it('lists applications with safe pagination and filters', async () => {
    const repository = {
      list: jest.fn().mockResolvedValue([[{ id: 'application-1' }], 3]),
    } as any;
    const useCase = new ListWholesaleApplicationsUseCase(repository);

    await expect(
      useCase.execute({
        page: -1,
        limit: 0,
        q: 'alice',
        status: wholesale_application_status.PENDING,
        customer_id: 'customer-1',
        sort_by: 'created_at',
        sort: 'desc',
      } as any),
    ).resolves.toEqual({
      items: [{ id: 'application-1' }],
      meta: { total: 3, page: 1, limit: 1, last_page: 3 },
    });

    expect(repository.list).toHaveBeenCalledWith({
      skip: 0,
      take: 1,
      filters: expect.objectContaining({
        q: 'alice',
        status: wholesale_application_status.PENDING,
        customer_id: 'customer-1',
      }),
    });
  });

  it('reviews pending applications and upgrades approved customer tier', async () => {
    const customerUpdate = jest.fn().mockResolvedValue({});
    const repository = {
      transaction: jest.fn((fn) =>
        fn({
          customer: {
            findUnique: jest.fn().mockResolvedValue({
              id: 'customer-1',
              user_id: 'user-1',
              is_guest: false,
            }),
            update: customerUpdate,
          },
        }),
      ),
      findById: jest.fn().mockResolvedValue({
        id: 'application-1',
        status: wholesale_application_status.PENDING,
        customer_id: 'customer-1',
      }),
      update: jest
        .fn()
        .mockResolvedValue({ id: 'application-1', email: 'alice@example.com' }),
    } as any;
    const useCase = new ReviewWholesaleApplicationUseCase(
      repository,
      reviewEmailService as never,
      reviewNotifications as never,
    );

    await useCase.execute(
      'application-1',
      { id: 'admin-1' },
      wholesale_application_status.APPROVED,
      { admin_note: 'Approved' } as any,
    );

    expect(customerUpdate).toHaveBeenCalledWith({
      where: { id: 'customer-1' },
      data: { customer_tier: customer_tier.WHOLESALE },
    });
    expect(repository.update).toHaveBeenCalledWith(
      'application-1',
      expect.objectContaining({
        status: wholesale_application_status.APPROVED,
        reviewed_by_id: 'admin-1',
        admin_note: 'Approved',
        customer_id: 'customer-1',
      }),
      expect.any(Object),
    );
  });

  it('rejects missing or already reviewed applications', async () => {
    await expect(
      new ReviewWholesaleApplicationUseCase(
        {
          transaction: jest.fn((fn) => fn({})),
          findById: jest.fn().mockResolvedValue(null),
        } as any,
        reviewEmailService as never,
        reviewNotifications as never,
      ).execute(
        'application-1',
        { id: 'admin-1' },
        wholesale_application_status.REJECTED,
        {} as any,
      ),
    ).rejects.toThrow('Wholesale application not found');

    await expect(
      new ReviewWholesaleApplicationUseCase(
        {
          transaction: jest.fn((fn) => fn({})),
          findById: jest.fn().mockResolvedValue({
            id: 'application-1',
            status: wholesale_application_status.APPROVED,
          }),
        } as any,
        reviewEmailService as never,
        reviewNotifications as never,
      ).execute(
        'application-1',
        { id: 'admin-1' },
        wholesale_application_status.REJECTED,
        {} as any,
      ),
    ).rejects.toThrow('Wholesale application has already been reviewed');
  });
});

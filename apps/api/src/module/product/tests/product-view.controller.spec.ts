import { User } from '@prisma/client';
import { ExcelTemplateService } from 'common/excel-template/excel-template.service';
import { ProductController } from '../product.controller';
import { ProductService } from '../product.service';

jest.mock('uuid', () => ({
  v4: jest.fn(() => '00000000-0000-4000-8000-000000000000'),
  validate: jest.fn(() => true),
}));

describe('ProductController view tracking', () => {
  const makeController = () => {
    const findBySlug = jest.fn().mockResolvedValue({
      id: 'product-1',
      slug: 'product',
      view_count: 10,
    });
    const recordView = jest
      .fn()
      .mockResolvedValue({ counted: true, view_count: 11 });
    const findFeed = jest.fn().mockResolvedValue({
      data: [{ id: 'product-1' }],
      pagination: {
        limit: 15,
        total: 1,
        nextCursor: null,
        hasNextPage: false,
      },
      meta: { priceRange: { min: 0, max: 100 } },
    });
    const productService = {
      findBySlug,
      recordView,
      findFeed,
    } as unknown as ProductService;

    return {
      controller: new ProductController(
        productService,
        {} as ExcelTemplateService,
      ),
      recordView,
      findFeed,
    };
  };

  it('does not record a view while fetching product data', async () => {
    const { controller, recordView } = makeController();

    await expect(
      controller.findBySlug(
        'product',
        undefined,
        undefined,
        undefined,
        undefined,
      ),
    ).resolves.toMatchObject({ id: 'product-1', view_count: 10 });

    expect(recordView).not.toHaveBeenCalled();
  });

  it('records an authenticated visitor by user ID', async () => {
    const { controller, recordView } = makeController();
    const user = { id: 'user-1' } as User;

    await controller.recordView('product-1', user, 'guest-1');

    expect(recordView).toHaveBeenCalledWith('product-1', 'user:user-1');
  });

  it('records an anonymous visitor by guest ID', async () => {
    const { controller, recordView } = makeController();

    await controller.recordView('product-1', undefined, 'guest-1');

    expect(recordView).toHaveBeenCalledWith('product-1', 'guest:guest-1');
  });

  it('delegates cursor feed options and returns cursor pagination', async () => {
    const { controller, findFeed } = makeController();
    const query = {
      page: 1,
      limit: 15,
      filters: {},
      prismaQuery: {
        where: { on_sale: true },
        skip: 0,
        take: 15,
        orderBy: [{ created_at: 'desc' }],
      },
    };

    const response = await controller.findFeed(
      query,
      'cursor-1',
      undefined,
      'created_at',
      'desc',
      undefined,
      undefined,
    );

    expect(findFeed).toHaveBeenCalledWith(
      { where: { on_sale: true }, take: 15 },
      {
        cursor: 'cursor-1',
        sortBy: 'created_at',
        direction: 'desc',
      },
      null,
    );
    expect(response.toJSON()).toMatchObject({
      data: [{ id: 'product-1' }],
      pagination: {
        limit: 15,
        total: 1,
        nextCursor: null,
        hasNextPage: false,
      },
    });
  });

  it('rejects page-based traversal on the cursor feed', async () => {
    const { controller, findFeed } = makeController();
    const query = {
      page: 2,
      limit: 15,
      filters: {},
      prismaQuery: { where: {}, skip: 15, take: 15, orderBy: [] },
    };

    await expect(
      controller.findFeed(
        query,
        undefined,
        '2',
        undefined,
        undefined,
        undefined,
        undefined,
      ),
    ).rejects.toThrow('page is not supported for product feeds');
    expect(findFeed).not.toHaveBeenCalled();
  });
});

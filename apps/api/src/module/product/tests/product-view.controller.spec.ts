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
    const productService = {
      findBySlug,
      recordView,
    } as unknown as ProductService;

    return {
      controller: new ProductController(
        productService,
        {} as ExcelTemplateService,
      ),
      recordView,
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
});

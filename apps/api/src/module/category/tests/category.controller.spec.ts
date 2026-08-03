jest.mock('uuid', () => ({
  v4: () => 'mock-uuid',
}));

import { CategoryController } from '../category.controller';

describe('CategoryController', () => {
  it('hard deletes a category through the standard DELETE endpoint', async () => {
    const categoryService = {
      remove: jest.fn().mockResolvedValue(undefined),
      hardRemove: jest.fn().mockResolvedValue(undefined),
    } as any;
    const controller = new CategoryController(categoryService, {} as any);

    await controller.remove('category-1');

    expect(categoryService.hardRemove).toHaveBeenCalledWith('category-1');
    expect(categoryService.remove).not.toHaveBeenCalled();
  });
});

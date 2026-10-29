import { CategoryRepository } from '../repositories/category.repository';

describe('CategoryRepository', () => {
  it('builds full category paths from the category tree', async () => {
    const prisma = {
      category: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'root', name: 'Gel Polish', parent_id: null },
          { id: 'child', name: 'DND', parent_id: 'root' },
          { id: 'grandchild', name: 'DC Duo', parent_id: 'child' },
        ]),
      },
    };
    const repository = new CategoryRepository(prisma as any);

    const pathMap = await repository.getCategoryPathMap();

    expect(pathMap.get('root')).toBe('Gel Polish');
    expect(pathMap.get('child')).toBe('Gel Polish > DND');
    expect(pathMap.get('grandchild')).toBe('Gel Polish > DND > DC Duo');
    expect(prisma.category.findMany).toHaveBeenCalledWith({
      where: { is_deleted: false },
      select: {
        id: true,
        name: true,
        parent_id: true,
      },
    });
  });
});

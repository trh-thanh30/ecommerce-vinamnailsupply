import { buildCategoryTree } from '../use-cases/category-tree.util';

describe('buildCategoryTree', () => {
  it('builds nested categories and rolls descendant product counts upward', () => {
    const categories = [
      { id: 'root', parent_id: null, name: 'Root', _count: { products: 2 } },
      {
        id: 'child-1',
        parent_id: 'root',
        name: 'Child 1',
        _count: { products: 3 },
      },
      {
        id: 'child-2',
        parent_id: 'root',
        name: 'Child 2',
        _count: { products: 4 },
      },
      {
        id: 'grandchild',
        parent_id: 'child-1',
        name: 'Grandchild',
        _count: { products: 5 },
      },
    ] as any;

    const tree = buildCategoryTree(categories);

    expect(tree).toHaveLength(1);
    expect(tree[0]).toMatchObject({
      id: 'root',
      _count: { products: 14 },
      children: [
        {
          id: 'child-1',
          _count: { products: 8 },
          children: [{ id: 'grandchild', _count: { products: 5 } }],
        },
        {
          id: 'child-2',
          _count: { products: 4 },
          children: [],
        },
      ],
    });
  });
});

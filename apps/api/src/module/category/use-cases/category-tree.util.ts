import { Category } from '@prisma/client';

type CategoryWithCount = Category & { _count?: { products: number } };

export type CategoryTreeNode = CategoryWithCount & {
  children: CategoryTreeNode[];
};

export function buildCategoryTree(
  categories: CategoryWithCount[],
  parentId: string | null = null,
): CategoryTreeNode[] {
  return categories
    .filter((category) => category.parent_id === parentId)
    .map((category) => {
      const children = buildCategoryTree(categories, category.id);

      const directCount = category._count?.products ?? 0;
      const childrenCount = children.reduce((sum, child) => {
        return sum + (child._count?.products ?? 0);
      }, 0);

      return {
        ...category,
        _count: {
          ...category._count,
          products: directCount + childrenCount,
        },
        children,
      };
    });
}

import { Category } from '@prisma/client';

export type CategoryTreeNode = Category & { children: CategoryTreeNode[] };

export function buildCategoryTree(
  categories: Category[],
  parentId: string | null = null,
): CategoryTreeNode[] {
  return categories
    .filter((category) => category.parent_id === parentId)
    .map((category) => ({
      ...category,
      children: buildCategoryTree(categories, category.id),
    }));
}

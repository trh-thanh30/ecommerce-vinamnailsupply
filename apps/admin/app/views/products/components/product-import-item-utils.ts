import type { CategoryTree } from '@/app/features/categories/api/category.api';

export type CategoryOption = {
  id: string;
  name: string;
  path: string;
  level: number;
};

export function flattenCategoryTree(
  categories: CategoryTree[],
  parentPath = '',
  level = 0,
): CategoryOption[] {
  return categories.flatMap((category) => {
    const path = parentPath ? `${parentPath} > ${category.name}` : category.name;
    return [
      {
        id: category.id,
        name: category.name,
        path,
        level,
      },
      ...flattenCategoryTree(category.children ?? [], path, level + 1),
    ];
  });
}

export function scrollToValidationField(container: HTMLDivElement | null, field?: string) {
  if (!container || !field) return;

  const target = container.querySelector<HTMLElement>(`[data-validation-field="${field}"]`);
  if (!target) return;

  const containerRect = container.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const top = targetRect.top - containerRect.top + container.scrollTop - 24;

  container.scrollTo({
    top: Math.max(0, top),
    behavior: 'smooth',
  });
}

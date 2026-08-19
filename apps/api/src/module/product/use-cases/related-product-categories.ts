export interface RelatedProductCategoryNode {
  id: string;
  parent_id: string | null;
  sort_order: number;
}

export function buildRelatedCategoryBuckets(
  categories: RelatedProductCategoryNode[],
  currentCategoryId: string,
): string[][] {
  const categoryById = new Map(
    categories.map((category) => [category.id, category]),
  );
  const currentCategory = categoryById.get(currentCategoryId);

  if (!currentCategory) return [];

  const childrenByParent = new Map<
    string | null,
    RelatedProductCategoryNode[]
  >();

  for (const category of categories) {
    const siblings = childrenByParent.get(category.parent_id) ?? [];
    siblings.push(category);
    childrenByParent.set(category.parent_id, siblings);
  }

  for (const children of childrenByParent.values()) {
    children.sort(
      (left, right) =>
        left.sort_order - right.sort_order || left.id.localeCompare(right.id),
    );
  }

  const seen = new Set<string>();
  const buckets: string[][] = [];
  const collectSubtree = (categoryId: string) => {
    const result: string[] = [];
    const queue = [categoryId];

    while (queue.length) {
      const id = queue.shift();
      if (!id || result.includes(id)) continue;

      result.push(id);
      queue.push(...(childrenByParent.get(id) ?? []).map((child) => child.id));
    }

    return result;
  };
  const addBucket = (categoryIds: string[]) => {
    const uniqueIds = categoryIds.filter((id) => {
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });

    if (uniqueIds.length) buckets.push(uniqueIds);
  };

  addBucket([currentCategory.id]);
  addBucket(collectSubtree(currentCategory.id).slice(1));

  let branch = currentCategory;
  while (branch.parent_id) {
    const parent = categoryById.get(branch.parent_id);
    if (!parent) break;

    const siblings = (childrenByParent.get(parent.id) ?? []).filter(
      (category) => category.id !== branch.id,
    );
    const siblingDescendants = siblings.flatMap((category) =>
      collectSubtree(category.id).slice(1),
    );

    addBucket(siblings.map((category) => category.id));
    addBucket(siblingDescendants);
    addBucket([parent.id]);
    branch = parent;
  }

  addBucket(categories.map((category) => category.id));

  return buckets;
}

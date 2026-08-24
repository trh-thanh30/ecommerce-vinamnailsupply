export function reconcileSelectionAfterCartItemAdded(
  selectedItemIds: string[] | null,
  currentItemIds: string[],
  addedItemId: string,
) {
  if (selectedItemIds === null) {
    return null;
  }

  const selectedIds = new Set(selectedItemIds);
  const hadSelectedAllItems =
    currentItemIds.length === 0 || currentItemIds.every((itemId) => selectedIds.has(itemId));

  if (hadSelectedAllItems) {
    selectedIds.add(addedItemId);
  }

  return [...selectedIds];
}

export function areAllCartItemsSelected(itemIds: string[], selectedItemIds: string[] | null) {
  if (itemIds.length === 0) {
    return false;
  }

  if (selectedItemIds === null) {
    return true;
  }

  const selectedIds = new Set(selectedItemIds);
  return itemIds.every((itemId) => selectedIds.has(itemId));
}

/**
 * @template T
 * @param {(page: number) => Promise<{ data: T[]; totalPages: number } | null>} fetchPage
 * @param {number} [maxPages]
 * @returns {Promise<T[]>}
 */
export async function collectPaginatedItems(fetchPage, maxPages = 200) {
  /** @type {T[]} */
  const items = [];

  for (let page = 1; page <= maxPages; page += 1) {
    const response = await fetchPage(page);

    if (!response) {
      break;
    }

    items.push(...response.data);

    if (page >= response.totalPages || response.data.length === 0) {
      break;
    }
  }

  return items;
}

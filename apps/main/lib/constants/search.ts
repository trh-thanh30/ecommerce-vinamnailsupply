export const MAX_SEARCH_QUERY_LENGTH = 80;

export const FALLBACK_SEARCH_SUGGESTIONS = [
  'CND Shellac',
  'Gel Polish',
  'Base Coat',
  'Top Coat',
  'Nail Art',
  'Diva Gel',
  'Cat Eye Polish',
];

export const normalizeSearchQuery = (query: string) =>
  query.trim().slice(0, MAX_SEARCH_QUERY_LENGTH);

export const limitSearchQueryInput = (query: string) => query.slice(0, MAX_SEARCH_QUERY_LENGTH);

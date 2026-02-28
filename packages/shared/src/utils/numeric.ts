/**
 * Formats a number or numeric string into a formatted string with dot separators
 * Example: 1000 -> "1.000", 1000000 -> "1.000.000"
 */
export const formatNumeric = (value: number | string | undefined | null): string => {
  if (value === undefined || value === null || value === '') return '';

  const numStr = typeof value === 'number' ? value.toString() : value.replace(/[^\d]/g, '');
  if (!numStr) return '';

  return numStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

/**
 * Parses a numeric string with dot separators into a pure number
 * Example: "1.000" -> 1000
 */
export const parseNumeric = (value: string | undefined | null): number => {
  if (!value) return 0;
  const numStr = value.replace(/\./g, '');
  return parseInt(numStr, 10) || 0;
};

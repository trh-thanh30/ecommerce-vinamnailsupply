/**
 * Formats a number or numeric string with dot thousand-separators.
 * When allowDecimals is true, only the integer part is formatted; the decimal part (after `.`) is preserved.
 *
 * Examples:
 *   formatNumeric(1000)            → "1.000"
 *   formatNumeric(1000000)         → "1.000.000"
 *   formatNumeric(14.49, true)     → "14.49"
 *   formatNumeric(1000.5, true)    → "1.000.5"
 */
export const formatNumeric = (
  value: number | string | undefined | null,
  allowDecimals = false,
): string => {
  if (value === undefined || value === null || value === '') return '';

  const strVal = typeof value === 'number' ? value.toString() : String(value);

  if (allowDecimals) {
    // Split on the first `.` — integer part gets thousand seps, decimal part kept as-is.
    const dotIndex = strVal.indexOf('.');
    const intPart = dotIndex >= 0 ? strVal.slice(0, dotIndex) : strVal;
    const decPart = dotIndex >= 0 ? strVal.slice(dotIndex + 1) : null;

    const cleanInt = intPart.replace(/[^\d]/g, '');
    if (!cleanInt && decPart === null) return '';

    const formattedInt = cleanInt.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return decPart !== null ? `${formattedInt}.${decPart}` : formattedInt;
  }

  // Integer-only mode
  const numStr = strVal.replace(/[^\d]/g, '');
  if (!numStr) return '';
  return numStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

/**
 * Parses a display string back to a JS number.
 * When allowDecimals is true, strips thousand-sep dots and treats remaining `.` as decimal.
 *
 * Examples:
 *   parseNumeric("1.000")        → 1000
 *   parseNumeric("1.000.5", true) → 1000.5
 *   parseNumeric("14.49", true)  → 14.49
 */
export const parseNumeric = (value: string | undefined | null, allowDecimals = false): number => {
  if (!value) return 0;

  if (allowDecimals) {
    // Remove thousand-sep dots (only those in groups of 3 from left), keep decimal dot.
    // Simple approach: remove all dots, find decimal dot by checking format.
    // Since NumericInput tracks decimal intent separately, here we can use heuristic:
    // Strip all dots → join → parseFloat
    // But we need to preserve the decimal `.`
    // The display format is e.g. "1.000.5" where last piece after last dot is decimal.
    const lastDot = value.lastIndexOf('.');
    if (lastDot === -1) return parseInt(value.replace(/\D/g, ''), 10) || 0;

    const afterLastDot = value.slice(lastDot + 1);
    if (afterLastDot.length === 3 && !afterLastDot.match(/[^\d]/)) {
      // Last segment is exactly 3 digits → could be thousand sep; treat as integer
      const intRaw = value.replace(/\./g, '');
      return parseInt(intRaw, 10) || 0;
    }
    // Last segment is not 3 digits → it's decimal
    const intRaw = value.slice(0, lastDot).replace(/\./g, '');
    return parseFloat(`${intRaw}.${afterLastDot}`) || 0;
  }

  const numStr = value.replace(/\./g, '');
  return parseInt(numStr, 10) || 0;
};

const currencyFormatters = new Map<string, Intl.NumberFormat>();

export function formatCurrency(
  value: string | number | null | undefined,
  currency = 'GBP',
  locale = 'en-GB',
) {
  if (value === null || value === undefined || value === '') return '-';

  const numericValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numericValue)) return '-';

  // Round up to two decimal places
  const roundedValue = Math.ceil(Math.round(numericValue * 1e9) / 1e7) / 100;

  const key = `${locale}:${currency}`;
  const formatter =
    currencyFormatters.get(key) ??
    new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
    });

  currencyFormatters.set(key, formatter);
  return formatter.format(roundedValue);
}

export function formatGBP(value: string | number | null | undefined) {
  return formatCurrency(value, 'GBP', 'en-GB');
}

export function formatDecimalNumber(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '0.00';
  const numericValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numericValue)) return '0.00';
  const roundedValue = Math.ceil(Math.round(numericValue * 1e9) / 1e7) / 100;
  return roundedValue.toFixed(2);
}

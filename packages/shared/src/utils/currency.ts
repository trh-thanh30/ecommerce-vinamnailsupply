const currencyFormatters = new Map<string, Intl.NumberFormat>();

export function formatCurrency(
  value: string | number | null | undefined,
  currency = 'GBP',
  locale = 'en-GB',
) {
  if (value === null || value === undefined || value === '') return '-';

  const numericValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numericValue)) return '-';

  const key = `${locale}:${currency}`;
  const formatter =
    currencyFormatters.get(key) ??
    new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
    });

  currencyFormatters.set(key, formatter);
  return formatter.format(numericValue);
}

export function formatGBP(value: string | number | null | undefined) {
  return formatCurrency(value, 'GBP', 'en-GB');
}

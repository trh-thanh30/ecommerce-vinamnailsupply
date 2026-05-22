export function formatCompactCount(value: number | string | null | undefined) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return '0';
  }

  if (numericValue < 10000) {
    return Math.trunc(numericValue).toLocaleString('en');
  }

  if (numericValue < 1000000) {
    return Intl.NumberFormat('en', {
      notation: 'compact',
      maximumFractionDigits: 0,
    }).format(numericValue);
  }

  return Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(numericValue);
}

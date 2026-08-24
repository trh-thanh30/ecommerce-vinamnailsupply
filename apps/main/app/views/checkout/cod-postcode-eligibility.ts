const UK_FULL_POSTCODE_PATTERN = /^([A-Z]{1,2}\d[A-Z\d]?)(\d[A-Z]{2})$/;

export type CodPostcodeEligibility = 'pending' | 'eligible' | 'ineligible';

function normalizePostcode(value: string) {
  return value.replace(/\s+/g, '').trim().toUpperCase();
}

export function resolveCodPostcodeEligibility(
  postcode: string | undefined,
  allowedPatterns: string[],
): CodPostcodeEligibility {
  const normalizedPostcode = normalizePostcode(postcode ?? '');
  const match = normalizedPostcode.match(UK_FULL_POSTCODE_PATTERN);
  if (!match) return 'pending';

  const outwardCode = match[1];
  const area = outwardCode?.match(/^[A-Z]{1,2}/)?.[0];
  if (!area || !outwardCode) return 'pending';

  const normalizedPatterns = new Set(allowedPatterns.map(normalizePostcode));
  return normalizedPatterns.has(area) || normalizedPatterns.has(outwardCode)
    ? 'eligible'
    : 'ineligible';
}

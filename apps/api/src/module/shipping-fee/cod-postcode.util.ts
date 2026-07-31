const COD_POSTCODE_AREA_PATTERN = /^[A-Z]{1,2}$/;
const COD_OUTWARD_CODE_PATTERN = /^[A-Z]{1,2}\d[A-Z\d]?$/;
const UK_FULL_POSTCODE_PATTERN = /^([A-Z]{1,2}\d[A-Z\d]?)(\d[A-Z]{2})$/;

export type CodPostcodeParts = {
  normalizedPostcode: string;
  area: string;
  outwardCode: string;
};

export function normalizeCodPostcode(value: string) {
  return value.replace(/\s+/g, '').trim().toUpperCase();
}

export function normalizeCodPostcodePattern(value: string) {
  const normalized = normalizeCodPostcode(value);

  if (
    !COD_POSTCODE_AREA_PATTERN.test(normalized) &&
    !COD_OUTWARD_CODE_PATTERN.test(normalized)
  ) {
    throw new Error(
      'Enter a UK postcode area or outward code, for example L or L15',
    );
  }

  return normalized;
}

export function parseCodPostcode(value: string): CodPostcodeParts | null {
  const normalizedPostcode = normalizeCodPostcode(value);
  const match = normalizedPostcode.match(UK_FULL_POSTCODE_PATTERN);
  if (!match) return null;

  const outwardCode = match[1];
  const area = outwardCode.match(/^[A-Z]{1,2}/)?.[0];
  if (!area) return null;

  return { normalizedPostcode, area, outwardCode };
}

export function isCodPostcodeAllowed(
  postcode: string,
  allowedPatterns: string[],
) {
  const parts = parseCodPostcode(postcode);
  if (!parts) return false;

  const normalizedPatterns = new Set(
    allowedPatterns.map(normalizeCodPostcodePattern),
  );

  return (
    normalizedPatterns.has(parts.area) ||
    normalizedPatterns.has(parts.outwardCode)
  );
}

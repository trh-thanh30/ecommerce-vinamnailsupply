import {
  isCodPostcodeAllowed,
  normalizeCodPostcodePattern,
  parseCodPostcode,
} from '../cod-postcode.util';

describe('COD postcode matching', () => {
  it('normalizes and parses a UK postcode', () => {
    expect(parseCodPostcode('l15 3jr')).toEqual({
      normalizedPostcode: 'L153JR',
      area: 'L',
      outwardCode: 'L15',
    });
  });

  it('matches an entire postcode area', () => {
    expect(isCodPostcodeAllowed('L15 3JR', ['L'])).toBe(true);
  });

  it('matches an exact outward code', () => {
    expect(isCodPostcodeAllowed('CH41 1AA', ['CH41'])).toBe(true);
  });

  it('does not match L1 against L10', () => {
    expect(isCodPostcodeAllowed('L10 1AA', ['L1'])).toBe(false);
  });

  it('rejects malformed customer postcodes', () => {
    expect(isCodPostcodeAllowed('Liverpool', ['L'])).toBe(false);
  });

  it('rejects full postcodes as admin patterns', () => {
    expect(() => normalizeCodPostcodePattern('L15 3JR')).toThrow(
      'Enter a UK postcode area or outward code',
    );
  });
});

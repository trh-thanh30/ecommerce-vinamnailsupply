import {
  hashIdentifier,
  normalizeIdentifier,
} from '../identifier-security.util';

describe('identifier security utilities', () => {
  it('normalizes and hashes identifiers without retaining plaintext', () => {
    const hash = hashIdentifier(' Public-Admin@Example.com ');

    expect(normalizeIdentifier(' Public-Admin@Example.com ')).toBe(
      'public-admin@example.com',
    );
    expect(hash).toHaveLength(24);
    expect(hash).not.toContain('public-admin');
    expect(hash).toBe(hashIdentifier('public-admin@example.com'));
  });
});

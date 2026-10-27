import {
  createEmailFingerprint,
  maskEmail,
  redactEmails,
} from '../email-security.util';

describe('email security utilities', () => {
  it('masks an email while retaining enough context for operations', () => {
    expect(maskEmail('admin@example.com')).toBe('ad***@example.com');
    expect(maskEmail('a@example.com')).toBe('a***@example.com');
  });

  it('redacts every email in an error message', () => {
    expect(
      redactEmails('Cannot send from sender@example.com to user@example.com'),
    ).toBe('Cannot send from se***@example.com to us***@example.com');
  });

  it('creates a stable fingerprint without exposing its input', () => {
    const fingerprint = createEmailFingerprint('Admin@Example.com', '123456');

    expect(fingerprint).toBe(
      createEmailFingerprint(' admin@example.com ', '123456'),
    );
    expect(fingerprint).not.toContain('admin');
    expect(fingerprint).toHaveLength(24);
  });
});

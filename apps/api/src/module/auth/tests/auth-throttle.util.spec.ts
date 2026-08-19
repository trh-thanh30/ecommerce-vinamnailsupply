import {
  ADMIN_LOGIN_THROTTLE,
  AUTH_RECOVERY_THROTTLE,
  getAuthIdentifierTracker,
  getAuthIpTracker,
} from '../utils/auth-throttle.util';
import { hashAuthIdentifier } from '../utils/auth-security.util';

describe('auth throttling', () => {
  it('builds a tracker from the IP and a hashed normalized identifier', () => {
    const request = {
      ip: '203.0.113.10',
      body: { usernameOrEmail: ' Public-Admin@Example.com ' },
    };

    expect(getAuthIpTracker(request)).toBe('203.0.113.10');
    expect(getAuthIdentifierTracker(request)).toBe(
      hashAuthIdentifier('public-admin@example.com'),
    );
    expect(getAuthIdentifierTracker(request)).not.toContain('Public-Admin');
    expect(getAuthIdentifierTracker(request)).not.toContain('@Example.com');
  });

  it('uses strict finite defaults for admin login and recovery', () => {
    const admin = ADMIN_LOGIN_THROTTLE.default;
    const adminIdentifier = ADMIN_LOGIN_THROTTLE['auth-identifier'];
    const recovery = AUTH_RECOVERY_THROTTLE.default;
    const recoveryIdentifier = AUTH_RECOVERY_THROTTLE['auth-identifier'];

    expect((admin.limit as () => number)()).toBe(5);
    expect((admin.ttl as () => number)()).toBe(60_000);
    expect((admin.blockDuration as () => number)()).toBe(300_000);
    expect((adminIdentifier.limit as () => number)()).toBe(5);
    expect((recovery.limit as () => number)()).toBe(3);
    expect((recovery.ttl as () => number)()).toBe(900_000);
    expect((recoveryIdentifier.limit as () => number)()).toBe(3);
  });
});

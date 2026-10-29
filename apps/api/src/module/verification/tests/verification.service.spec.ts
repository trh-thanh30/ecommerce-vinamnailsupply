import { VerificationService } from '../verification.service';

describe('VerificationService Redis key privacy', () => {
  it('uses an opaque subject hash for code, attempt and rate-limit keys', async () => {
    const set = jest.fn();
    const exec = jest.fn().mockResolvedValue([]);
    const redis = {
      incr: jest.fn().mockResolvedValue(1),
      expire: jest.fn().mockResolvedValue(1),
      multi: jest.fn().mockReturnValue({ set, exec }),
    };
    const service = new VerificationService({
      getClient: jest.fn().mockReturnValue(redis),
    } as any);

    await service.generate({
      namespace: 'password_reset',
      subject: 'public-admin@example.com',
      ttlSec: 60,
    });

    const rateKey = redis.incr.mock.calls[0][0] as string;
    const storedKeys = set.mock.calls.map((call) => call[0] as string);

    expect(rateKey).toMatch(/^verify:password_reset:[a-f0-9]{24}:rate$/);
    expect(storedKeys).toEqual([
      expect.stringMatching(/^verify:password_reset:[a-f0-9]{24}:code$/),
      expect.stringMatching(/^verify:password_reset:[a-f0-9]{24}:attempts$/),
    ]);
    expect([rateKey, ...storedKeys].join(':')).not.toContain(
      'public-admin@example.com',
    );
  });
});

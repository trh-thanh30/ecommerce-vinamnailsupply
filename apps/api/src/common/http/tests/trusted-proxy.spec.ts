import express from 'express';
import { configureTrustedProxy } from '../trusted-proxy';

type TrustProxyFunction = (address: string, hop: number) => boolean;

describe('configureTrustedProxy', () => {
  it('does not trust the direct peer by default', () => {
    const app = express();
    configureTrustedProxy(app, undefined);
    const trustProxy = app.get('trust proxy fn') as TrustProxyFunction;

    expect(trustProxy('127.0.0.1', 0)).toBe(false);
  });

  it('trusts only addresses covered by the configured allowlist', () => {
    const app = express();
    configureTrustedProxy(app, 'loopback');
    const trustProxy = app.get('trust proxy fn') as TrustProxyFunction;

    expect(trustProxy('127.0.0.1', 0)).toBe(true);
    expect(trustProxy('203.0.113.10', 1)).toBe(false);
  });

  it.each(['true', '1', '0.0.0.0/0', '::/0', 'proxy.example.com'])(
    'rejects unsafe or ambiguous proxy setting %s',
    (value) => {
      const app = express();
      expect(() => configureTrustedProxy(app, value)).toThrow(
        'Invalid trusted proxy entry',
      );
    },
  );
});

import { isIP } from 'node:net';

type ExpressSettings = {
  set(setting: string, value: unknown): unknown;
};

const EXPRESS_PROXY_GROUPS = new Set(['loopback', 'linklocal', 'uniquelocal']);

export function configureTrustedProxy(
  app: ExpressSettings,
  rawValue = process.env.TRUSTED_PROXY_CIDRS,
): string[] {
  const trustedProxies = parseTrustedProxies(rawValue);
  if (trustedProxies.length > 0) {
    app.set('trust proxy', trustedProxies);
  }
  return trustedProxies;
}

export function parseTrustedProxies(rawValue?: string): string[] {
  if (!rawValue?.trim()) {
    return [];
  }

  const proxies = rawValue
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  for (const proxy of proxies) {
    if (!isSafeProxyEntry(proxy)) {
      throw new Error(`Invalid trusted proxy entry: ${proxy}`);
    }
  }

  return [...new Set(proxies)];
}

function isSafeProxyEntry(proxy: string): boolean {
  if (EXPRESS_PROXY_GROUPS.has(proxy)) {
    return true;
  }

  const parts = proxy.split('/');
  if (parts.length > 2) {
    return false;
  }

  const family = isIP(parts[0]);
  if (family === 0) {
    return false;
  }
  if (parts.length === 1) {
    return true;
  }

  const prefix = Number(parts[1]);
  const maxPrefix = family === 4 ? 32 : 128;
  return Number.isInteger(prefix) && prefix > 0 && prefix <= maxPrefix;
}

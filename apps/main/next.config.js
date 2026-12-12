/* eslint-env node */
/* global process */
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sharedSource = path.resolve(__dirname, '../../packages/shared/src/index.ts');
const sharedSourceRelative = '../../packages/shared/src/index.ts';
const assetHostname = process.env.NEXT_PUBLIC_ASSET_HOST || 'assets.vinamnailsupply.co.uk';
const apiOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL ?? '').origin;
  } catch {
    return null;
  }
})();
const isProduction = process.env.NODE_ENV === 'production';
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  `script-src 'self' 'unsafe-inline'${isProduction ? '' : " 'unsafe-eval'"} https://js.stripe.com https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self'${apiOrigin ? ` ${apiOrigin}` : ''} https://api.stripe.com https://*.stripe.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://cloudflareinsights.com${isProduction ? '' : ' http://localhost:* http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:*'}`,
  "frame-src 'self' https://js.stripe.com https://hooks.stripe.com https://checkout.stripe.com https://www.youtube.com https://www.youtube-nocookie.com",
  "worker-src 'self' blob:",
  "media-src 'self' blob: https:",
  "manifest-src 'self'",
  ...(isProduction ? ['upgrade-insecure-requests'] : []),
].join('; ');
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: contentSecurityPolicy,
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'X-Permitted-Cross-Domain-Policies',
    value: 'none',
  },
];
const developmentImagePatterns =
  process.env.NODE_ENV === 'production'
    ? []
    : [
        {
          protocol: 'http',
          hostname: 'localhost',
          port: '9000',
        },
        {
          protocol: 'http',
          hostname: '127.0.0.1',
          port: '9000',
        },
        {
          protocol: 'http',
          hostname: 'localhost',
          port: '3000',
        },
        {
          protocol: 'http',
          hostname: '127.0.0.1',
          port: '3000',
        },
        {
          protocol: 'http',
          hostname: '172.20.10.2',
          port: '3000',
        },
      ];

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  // Allow testing the dev server from a phone over the local network.
  allowedDevOrigins: ['192.168.1.14'],
  turbopack: {
    resolveAlias: {
      '@repo/shared': sharedSourceRelative,
    },
  },
  webpack: (config) => {
    config.resolve.alias['@repo/shared'] = sharedSource;
    return config;
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        source: '/',
        headers: [
          {
            key: 'Link',
            value:
              '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json", </openapi.json>; rel="service-desc"; type="application/vnd.oai.openapi+json", </docs/api>; rel="service-doc"; type="text/html", </.well-known/agent-skills/index.json>; rel="service-meta"; type="application/json", </>; rel="alternate"; type="text/markdown"',
          },
          {
            key: 'Vary',
            value: 'Accept',
          },
        ],
      },
      {
        source: '/:path*\\.(jpg|jpeg|png|webp|avif|svg|ico)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
  images: {
    // Asset images are served by a separate CDN. When that origin is slow or
    // unavailable, Next's server-side optimizer queues one request per image
    // and can exhaust the frontend workers (the browser then sees a blank
    // application). Keep external images fail-open and let the browser request
    // the CDN directly; re-enable the optimizer explicitly once the asset
    // origin is healthy again.
    unoptimized:
      process.env.NODE_ENV !== 'production' ||
      process.env.NEXT_PUBLIC_ENABLE_IMAGE_OPTIMIZATION !== 'true',
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: 'https',
        hostname: assetHostname,
      },
      {
        protocol: 'https',
        hostname: 'placehold.co',
      },
      {
        protocol: 'https',
        hostname: 'www.hollywoodnailssupply.co.uk',
      },
      {
        protocol: 'https',
        hostname: 's.w.org',
      },
      ...developmentImagePatterns,
    ],
  },
};

export default nextConfig;

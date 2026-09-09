/* eslint-env node */
/* global process */
import { withSentryConfig } from '@sentry/nextjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sharedSource = path.resolve(__dirname, '../../packages/shared/src/index.ts');
const sharedSourceRelative = '../../packages/shared/src/index.ts';
const assetHostname = process.env.NEXT_PUBLIC_ASSET_HOST || 'assets.vinamnailsupply.co.uk';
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
  transpilePackages: ['import-in-the-middle', 'require-in-the-middle'],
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

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,

  // Source map upload auth token
  authToken: process.env.SENTRY_AUTH_TOKEN,

  // Upload wider set of client source files for better stack trace resolution
  widenClientFileUpload: true,

  // Create a proxy API route to bypass ad-blockers
  tunnelRoute: '/monitoring',

  // Suppress non-CI build output
  silent: !process.env.CI,

  // NOTE: Do NOT add webpack.treeshake options — this app uses Turbopack
});

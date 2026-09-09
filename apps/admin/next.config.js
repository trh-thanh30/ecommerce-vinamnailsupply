/* eslint-env node */
/* global process */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withSentryConfig } from '@sentry/nextjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sharedSource = path.resolve(__dirname, '../../packages/shared/src/index.ts');
const sharedSourceRelative = '../../packages/shared/src/index.ts';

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
  images: {
    unoptimized: true,
    remotePatterns: [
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
        protocol: 'https',
        hostname: 'placehold.co',
      },
    ],
  },
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,

  authToken: process.env.SENTRY_AUTH_TOKEN,

  widenClientFileUpload: true,

  tunnelRoute: '/monitoring',

  silent: !process.env.CI,

  // NOTE: Do NOT add webpack.treeshake options — this app uses Turbopack
});

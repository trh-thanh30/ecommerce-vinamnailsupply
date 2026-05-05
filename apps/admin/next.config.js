import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sharedSource = path.resolve(__dirname, '../../packages/shared/src/index.ts');
const sharedSourceRelative = '../../packages/shared/src/index.ts';
const adminBasePath = globalThis.process?.env?.NEXT_PUBLIC_BASE_PATH || '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  basePath: adminBasePath,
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
    domains: ['localhost', '127.0.0.1', '0.0.0.0'],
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

export default nextConfig;

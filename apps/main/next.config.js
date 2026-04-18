/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  images: {
    unoptimized: true,
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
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
      {
        protocol: 'https',
        hostname: 'www.hollywoodnailssupply.co.uk',
      },
      {
        protocol: 'https',
        hostname: 's.w.org',
      },
      {
        protocol: 'http',
        hostname: '172.20.10.2',
        port: '3000',
      },
    ],
  },
};

export default nextConfig;

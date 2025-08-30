/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@gainz-trackerz/shared'],
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  },
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '9000',
        pathname: '/gainz-uploads/**',
      },
      {
        protocol: 'https',
        hostname: '*.usda.gov',
      },
    ],
  },
}

module.exports = nextConfig
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@zara/config', '@zara/shared-types', '@zara/validation'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;


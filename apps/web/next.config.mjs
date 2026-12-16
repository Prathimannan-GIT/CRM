/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@zyra/config', '@zyra/shared-types', '@zyra/validation'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;


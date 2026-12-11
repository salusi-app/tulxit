/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // situs statis penuh: hasil build ada di folder out/
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
};
export default nextConfig;

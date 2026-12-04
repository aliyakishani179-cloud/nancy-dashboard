/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['mongoose'],
  },
  // Suppress hydration warnings from browser extensions
  reactStrictMode: false,
}
module.exports = nextConfig

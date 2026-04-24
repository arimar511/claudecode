/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['@anthropic-ai/sdk'],
  },
  images: {
    domains: ['media.licdn.com', 'lh3.googleusercontent.com'],
  },
}

module.exports = nextConfig

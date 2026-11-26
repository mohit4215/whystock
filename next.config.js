/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['yahoo-finance2'],
  },
  ...(process.env.GITHUB_ACTIONS ? { output: 'export', basePath: '/whystock' } : {}),
  images: {
    unoptimized: true,
  },
}

module.exports = nextConfig

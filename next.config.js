/** @type {import('next').NextConfig} */
const isMobile = process.env.BUILD_TARGET === 'mobile';

const nextConfig = {
  // Remove basePath for mobile build
  ...(isMobile ? {} : { basePath: '/store' }),
  // Enable static export for mobile
  ...(isMobile ? { output: 'export', images: { unoptimized: true } } : {}),
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Permissions-Policy',
            value: 'microphone=(self)',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;

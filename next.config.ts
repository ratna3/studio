import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
  devIndicators: {
    buildActivity: false,
  },
  // The following line is important for development in environments like Firebase Studio
  experimental: {
    // This allows all cross-origin requests in development.
    // In a production environment, you should be more specific.
    allowedDevOrigins: ['**'],
  },
};

export default nextConfig;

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
      {
        protocol: 'https',
        hostname: 'storage.googleapis.com',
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
  webpack: (config, { isServer }) => {
    // This is to support the 'wav' package which has some node-specific dependencies.
    if (!isServer) {
        config.resolve.fallback = {
            ...config.resolve.fallback,
            fs: false,
            'node-fetch': false,
        };
    }
    return config;
  },
};

export default nextConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config) => {
    // Standard Node.js polyfill fallbacks
    config.resolve.fallback = {
      fs: false, net: false, tls: false,
      crypto: false, stream: false, path: false,
    };

    // MetaMask SDK pulls in React Native storage — stub it out for browser
    config.resolve.alias = {
      ...config.resolve.alias,
      '@react-native-async-storage/async-storage': false,
      'pino-pretty': false,
      'lokijs': false,
      'encoding': false,
    };

    return config;
  },
};

module.exports = nextConfig;

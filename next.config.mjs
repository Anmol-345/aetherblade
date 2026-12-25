import path from 'node:path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: path.resolve(process.cwd()),
  transpilePackages: [
    '@gear-js/api',
    'sails-js',
    'sails-js-parser',
    '@polkadot/api',
    '@polkadot/extension-dapp',
  ],
  webpack: (config, { isServer, webpack }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
      const assertShimPath = path.resolve(process.cwd(), 'src/lib/vara/assertShim.js');
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/^node:assert$/, assertShimPath),
      );
      config.resolve.alias = {
        ...config.resolve.alias,
        assert: assertShimPath,
      };
    }
    return config;
  },
};

export default nextConfig;

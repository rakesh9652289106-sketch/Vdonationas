/** @type {import('next').NextConfig} */
const isStaticExport = process.env.NODE_ENV === 'production' && !process.env.VERCEL;

const nextConfig = {
  reactStrictMode: true,
  ...(isStaticExport ? { output: 'export' } : {}), // Static export only for Capacitor APK builds (not Vercel/dev)
  trailingSlash: true,     // Required for static export routing
  images: {
    unoptimized: true,     // Required for static export (no server-side image optimization)
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'upload.wikimedia.org' },
      { protocol: 'https', hostname: 'via.placeholder.com' },
      { protocol: 'https', hostname: 'api.qrserver.com' },
    ],
  },
};

export default nextConfig;

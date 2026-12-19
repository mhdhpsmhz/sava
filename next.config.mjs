/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: false,
  },
  // Allow access to remote image placeholder.
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "picsum.photos",
        port: "",
        pathname: "/**",
      },
    ],
  },
  output: "standalone",
  // Keep Turbopack rooted in this app when a parent folder has another lockfile.
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;

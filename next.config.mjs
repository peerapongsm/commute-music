/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  basePath: "/commute-music",
  trailingSlash: true,
  images: { unoptimized: true },
};
export default nextConfig;

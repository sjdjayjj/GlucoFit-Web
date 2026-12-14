/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // 避免打包 undici 导致其原生 net/tls 连接行为异常
  serverExternalPackages: ["undici"],
};

export default nextConfig;

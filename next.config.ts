import type { NextConfig } from "next";

const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  /* config options here */
  basePath: basePath || undefined,
  output: "standalone", // Docker 部署：产出独立可运行的 .next/standalone
  // Prisma Client 依赖生成产物与原生引擎，交由 Node 运行时加载，避免 Turbopack 打包解析失败
  serverExternalPackages: ["@prisma/client", ".prisma/client"],
  async redirects() {
    return [
      { source: "/camp", destination: "/play", permanent: false },
      { source: "/codex", destination: "/collection", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

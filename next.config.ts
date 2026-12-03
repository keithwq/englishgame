import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone", // Docker 部署：产出独立可运行的 .next/standalone
  // Prisma Client 依赖生成产物与原生引擎，交由 Node 运行时加载，避免 Turbopack 打包解析失败
  serverExternalPackages: ["@prisma/client", ".prisma/client"],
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

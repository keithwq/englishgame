# ===== 依赖安装 =====
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ===== 构建 =====
FROM node:20-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# 生产使用 PostgreSQL：把 schema 的 provider 从 sqlite 切到 postgresql（本地开发仍保持 sqlite）
RUN sed -i 's/provider = "sqlite"/provider = "postgresql"/' prisma/schema.prisma
RUN npx prisma generate
RUN npm run build

# ===== 运行时 =====
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/data/words ./data/words
COPY --from=build /app/package.json ./package.json

# standalone trace 不一定带 CLI 可执行文件，补装 prisma / tsx 供启动期 db push + seed
RUN npm install --no-save --no-audit --no-fund prisma@6.19.3 tsx@4.23.15

COPY docker-entrypoint.sh /app/docker-entrypoint.sh
# 兼容 Windows 下可能混入的 CRLF
RUN sed -i 's/\r$//' /app/docker-entrypoint.sh && chmod +x /app/docker-entrypoint.sh

EXPOSE 3000
ENV PORT=3000 HOSTNAME=0.0.0.0

ENTRYPOINT ["/app/docker-entrypoint.sh"]

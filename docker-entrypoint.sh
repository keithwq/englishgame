#!/bin/sh
set -e

echo "▶ [1/3] 生成 Prisma Client..."
npx prisma generate

echo "▶ [2/3] 同步数据库表结构 (prisma db push)，最多等待 60s..."
for i in $(seq 1 30); do
  if npx prisma db push --skip-generate --accept-data-loss >/tmp/push.log 2>&1; then
    echo "✓ 数据库表结构同步完成"
    break
  fi
  echo "  等待数据库就绪... ($i/30)"
  tail -1 /tmp/push.log 2>/dev/null || true
  sleep 2
done

echo "▶ [3/3] 检查是否需要初始化种子数据..."
EMPTY=$(node -e "const{PrismaClient}=require('@prisma/client');const p=new PrismaClient();p.course.count().then(n=>{console.log(n)}).catch(()=>{console.log(-1)})" 2>/dev/null || echo "-1")
if [ "$EMPTY" = "0" ]; then
  echo "  数据库为空，导入课程/单词/语法种子数据..."
  if npx tsx prisma/seed.ts >/tmp/seed.log 2>&1; then
    echo "✓ 种子数据导入完成"
  else
    echo "⚠ seed 失败（详见下方），应用仍会启动，可稍后手动执行："
    echo "    docker compose exec app npx tsx prisma/seed.ts"
    tail -5 /tmp/seed.log 2>/dev/null || true
  fi
else
  echo "  已有数据 (courses=$EMPTY)，跳过 seed"
fi

echo "▶ 启动应用 (port ${PORT:-3000})..."
exec node server.js

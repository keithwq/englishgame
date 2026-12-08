import { test } from "node:test";
import assert from "node:assert/strict";
import { DEV_DEFAULT_JWT_SECRET, resolveJwtSecret } from "./auth";

test("resolveJwtSecret 在开发环境允许默认密钥，但在生产运行时强制拦截弱密钥与默认密钥", () => {
  // 开发环境回退默认密钥
  const devSecret = resolveJwtSecret({ NODE_ENV: "development" } as NodeJS.ProcessEnv);
  assert.equal(new TextDecoder().decode(devSecret), DEV_DEFAULT_JWT_SECRET);

  // Next.js 构建阶段允许暂不提供生产运行时密钥
  const buildSecret = resolveJwtSecret({
    NODE_ENV: "production",
    NEXT_PHASE: "phase-production-build",
  } as NodeJS.ProcessEnv);
  assert.equal(new TextDecoder().decode(buildSecret), DEV_DEFAULT_JWT_SECRET);

  // 生产运行时缺失 / 短密钥 / 默认密钥均抛错阻断
  assert.throws(
    () => resolveJwtSecret({ NODE_ENV: "production" } as NodeJS.ProcessEnv),
    /JWT_SECRET/,
  );
  assert.throws(
    () =>
      resolveJwtSecret({
        NODE_ENV: "production",
        JWT_SECRET: "too-short-secret",
      } as NodeJS.ProcessEnv),
    /32/,
  );
  assert.throws(
    () =>
      resolveJwtSecret({
        NODE_ENV: "production",
        JWT_SECRET: DEV_DEFAULT_JWT_SECRET,
      } as NodeJS.ProcessEnv),
    /默认/,
  );
  assert.throws(
    () =>
      resolveJwtSecret({
        NODE_ENV: "production",
        JWT_SECRET: "change-me-in-production-0123456789abcdef",
      } as NodeJS.ProcessEnv),
    /默认/,
  );

  // 合规 32+ 随机密钥通过
  const strong = "prod-strong-random-key-8c2f4e91a7b3d50619e4";
  const resolved = resolveJwtSecret({
    NODE_ENV: "production",
    JWT_SECRET: strong,
  } as NodeJS.ProcessEnv);
  assert.equal(new TextDecoder().decode(resolved), strong);
});

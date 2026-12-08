import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { normalizeRedeemCode } from "@/lib/membership";

const ROOT = process.cwd();
const CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function loadDotEnvIfNeeded() {
  if (process.env.DATABASE_URL) return;
  const envPath = path.join(ROOT, ".env");
  if (!existsSync(envPath)) return;
  const raw = readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function getFlag(args: string[], name: string): string | undefined {
  const idx = args.indexOf(name);
  if (idx === -1 || idx + 1 >= args.length) return undefined;
  return args[idx + 1];
}

function randomSegment(length: number): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += CHARSET[bytes[i] % CHARSET.length];
  }
  return out;
}

function generateCode(prefix: string): string {
  const cleanPrefix = normalizeRedeemCode(prefix || "YCVIP").replace(/[^A-Z0-9]/g, "") || "YCVIP";
  return `${cleanPrefix}-${randomSegment(4)}-${randomSegment(4)}`;
}

async function cmdGenerate(prisma: PrismaClient, args: string[]) {
  const batchLabel = (getFlag(args, "--batch") || "首批创始体验官").trim();
  const durationDays = Math.max(1, Math.floor(Number(getFlag(args, "--days") || 30)));
  const count = Math.max(1, Math.min(500, Math.floor(Number(getFlag(args, "--count") || 1))));
  const maxUses = Math.max(1, Math.floor(Number(getFlag(args, "--max-uses") || 1)));
  const prefix = getFlag(args, "--prefix") || "YCVIP";
  const customCodeRaw = getFlag(args, "--custom-code");
  const expiresRaw = getFlag(args, "--expires");
  const note = getFlag(args, "--note")?.trim() || null;
  const outPath = getFlag(args, "--out");

  let expiresAt: Date | null = null;
  if (expiresRaw) {
    expiresAt = new Date(`${expiresRaw}T23:59:59.999Z`);
    if (!Number.isFinite(expiresAt.getTime())) {
      throw new Error(`无效的 --expires 日期: ${expiresRaw}`);
    }
  }

  const created: { code: string; batchLabel: string; durationDays: number; maxUses: number }[] = [];

  if (customCodeRaw) {
    const code = normalizeRedeemCode(customCodeRaw);
    await prisma.vipRedeemCode.create({
      data: { code, batchLabel, durationDays, maxUses, expiresAt, note },
    });
    created.push({ code, batchLabel, durationDays, maxUses });
  } else {
    while (created.length < count) {
      const code = generateCode(prefix);
      const exists = await prisma.vipRedeemCode.findUnique({ where: { code }, select: { id: true } });
      if (exists) continue;
      await prisma.vipRedeemCode.create({
        data: { code, batchLabel, durationDays, maxUses, expiresAt, note },
      });
      created.push({ code, batchLabel, durationDays, maxUses });
    }
  }

  if (outPath) {
    const abs = path.resolve(ROOT, outPath);
    const lines = [
      "code,batchLabel,durationDays,maxUses,expiresAt",
      ...created.map(
        (c) =>
          `${c.code},"${c.batchLabel.replace(/"/g, '""')}",${c.durationDays},${c.maxUses},${expiresAt ? expiresAt.toISOString() : ""}`,
      ),
    ];
    writeFileSync(abs, `${lines.join("\n")}\n`, "utf8");
  }

  console.log(JSON.stringify({ ok: true, generated: created.length, codes: created }, null, 2));
}

async function cmdList(prisma: PrismaClient, args: string[]) {
  const batchLabel = getFlag(args, "--batch")?.trim();
  const rows = await prisma.vipRedeemCode.findMany({
    where: batchLabel ? { batchLabel } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      code: true,
      batchLabel: true,
      durationDays: true,
      maxUses: true,
      usedCount: true,
      disabled: true,
      expiresAt: true,
      createdAt: true,
    },
  });
  console.log(JSON.stringify({ ok: true, count: rows.length, rows }, null, 2));
}

async function cmdStats(prisma: PrismaClient, args: string[]) {
  const batchLabel = getFlag(args, "--batch")?.trim();
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86_400_000);

  const [codes, logs] = await Promise.all([
    prisma.vipRedeemCode.findMany({
      where: batchLabel ? { batchLabel } : undefined,
      select: { maxUses: true, usedCount: true, disabled: true },
    }),
    prisma.vipRedeemLog.findMany({
      where: batchLabel ? { batchLabel } : undefined,
      select: { userId: true },
    }),
  ]);

  const uniqueUserIds = Array.from(new Set(logs.map((l) => l.userId)));
  let activeVipUsers = 0;
  let retained7dUsers = 0;

  if (uniqueUserIds.length > 0) {
    const [vipCount, activeSessions] = await Promise.all([
      prisma.user.count({
        where: {
          id: { in: uniqueUserIds },
          OR: [
            { membershipExpiresAt: { gt: now } },
            { membershipExpiresAt: null, membershipTier: "vip" },
          ],
        },
      }),
      prisma.studySession.findMany({
        where: {
          userId: { in: uniqueUserIds },
          startedAt: { gte: sevenDaysAgo },
        },
        distinct: ["userId"],
        select: { userId: true },
      }),
    ]);
    activeVipUsers = vipCount;
    retained7dUsers = activeSessions.length;
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        batchLabel: batchLabel || "ALL",
        totalCodes: codes.length,
        totalQuota: codes.reduce((acc, c) => acc + c.maxUses, 0),
        totalRedemptions: logs.length,
        uniqueRedeemedUsers: uniqueUserIds.length,
        activeVipUsers,
        retained7dUsers,
      },
      null,
      2,
    ),
  );
}

async function cmdDisable(prisma: PrismaClient, args: string[]) {
  const rawCode = getFlag(args, "--code");
  if (!rawCode) {
    throw new Error("请提供 --code 参数");
  }
  const code = normalizeRedeemCode(rawCode);
  const updated = await prisma.vipRedeemCode.updateMany({
    where: { code },
    data: { disabled: true },
  });
  console.log(JSON.stringify({ ok: updated.count > 0, code, disabled: updated.count > 0 }));
}

async function main() {
  loadDotEnvIfNeeded();
  const [sub, ...rest] = process.argv.slice(2);
  const prisma = new PrismaClient();
  try {
    if (sub === "generate") {
      await cmdGenerate(prisma, rest);
    } else if (sub === "list") {
      await cmdList(prisma, rest);
    } else if (sub === "stats") {
      await cmdStats(prisma, rest);
    } else if (sub === "disable") {
      await cmdDisable(prisma, rest);
    } else {
      console.log(
        "Usage: tsx scripts/vip-codes.ts <generate|list|stats|disable> [options]",
      );
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}

void main();

import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const BACKUP_PREFIX = "yuchong-backup-";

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

function parseCliArgs(argv) {
  let outDir = process.env.DB_BACKUP_DIR || path.join(ROOT, ".backups");
  let retentionDays = Number(process.env.DB_BACKUP_RETENTION_DAYS || 14);
  let dryRun = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--out-dir" && argv[i + 1]) {
      outDir = path.resolve(argv[i + 1]);
      i += 1;
    } else if (arg === "--retention-days" && argv[i + 1]) {
      retentionDays = Number(argv[i + 1]);
      i += 1;
    } else if (arg === "--dry-run") {
      dryRun = true;
    }
  }

  if (!Number.isFinite(retentionDays) || retentionDays < 1) {
    retentionDays = 14;
  }
  return { outDir, retentionDays: Math.floor(retentionDays), dryRun };
}

function formatTimestamp(d = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function resolveSqlitePath(databaseUrl) {
  const raw = databaseUrl.replace(/^file:/, "").split("?")[0];
  if (path.isAbsolute(raw)) return raw;
  const prismaRelative = path.resolve(ROOT, "prisma", raw);
  if (existsSync(prismaRelative)) return prismaRelative;
  return path.resolve(ROOT, raw);
}

function backupSqlite(dbPath, destPath) {
  const pyBin = process.env.PYTHON_BIN || "python";
  const pyCode = [
    "import sqlite3, sys",
    "src = sqlite3.connect(sys.argv[1])",
    "dst = sqlite3.connect(sys.argv[2])",
    "src.backup(dst)",
    "dst.close()",
    "src.close()",
  ].join("\n");

  try {
    execFileSync(pyBin, ["-c", pyCode, dbPath, destPath], {
      stdio: "pipe",
      windowsHide: true,
    });
    return "sqlite3-hot-backup";
  } catch {
    copyFileSync(dbPath, destPath);
    return "file-copy";
  }
}

function backupPostgres(databaseUrl, destPath) {
  const pgDumpBin = process.env.PG_DUMP_BIN || "pg_dump";
  execFileSync(
    pgDumpBin,
    ["--format=custom", "--no-owner", "--no-acl", "-f", destPath, databaseUrl],
    {
      stdio: "pipe",
      windowsHide: true,
    },
  );
  return "pg_dump";
}

function pruneOldBackups(outDir, retentionDays, nowMs = Date.now()) {
  if (!existsSync(outDir)) return [];
  const maxAgeMs = retentionDays * 86_400_000;
  const removed = [];
  for (const name of readdirSync(outDir)) {
    if (!name.startsWith(BACKUP_PREFIX)) continue;
    const full = path.join(outDir, name);
    const st = statSync(full);
    if (!st.isFile()) continue;
    if (nowMs - st.mtimeMs > maxAgeMs) {
      unlinkSync(full);
      removed.push(name);
    }
  }
  return removed;
}

function main() {
  loadDotEnvIfNeeded();
  const { outDir, retentionDays, dryRun } = parseCliArgs(process.argv.slice(2));
  const databaseUrl = (process.env.DATABASE_URL || "file:./dev.db").trim();
  const stamp = formatTimestamp();

  const isPostgres =
    databaseUrl.startsWith("postgres://") || databaseUrl.startsWith("postgresql://");

  if (dryRun) {
    console.log(
      JSON.stringify({
        ok: true,
        dryRun: true,
        engine: isPostgres ? "postgresql" : "sqlite",
        outDir,
        retentionDays,
      }),
    );
    return;
  }

  mkdirSync(outDir, { recursive: true });
  let destPath;
  let method;

  if (isPostgres) {
    destPath = path.join(outDir, `${BACKUP_PREFIX}${stamp}.dump`);
    method = backupPostgres(databaseUrl, destPath);
  } else {
    const srcPath = resolveSqlitePath(databaseUrl);
    if (!existsSync(srcPath)) {
      console.error(`SQLite database file not found: ${srcPath}`);
      process.exit(1);
    }
    destPath = path.join(outDir, `${BACKUP_PREFIX}${stamp}.db`);
    method = backupSqlite(srcPath, destPath);
  }

  const sizeBytes = statSync(destPath).size;
  if (sizeBytes <= 0) {
    console.error("Backup verification failed: output file is empty");
    process.exit(1);
  }

  const pruned = pruneOldBackups(outDir, retentionDays);
  console.log(
    JSON.stringify({
      ok: true,
      engine: isPostgres ? "postgresql" : "sqlite",
      method,
      file: destPath,
      sizeBytes,
      retentionDays,
      prunedCount: pruned.length,
    }),
  );
}

main();

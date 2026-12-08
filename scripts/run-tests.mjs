import { readdirSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, "src");

function collectTestFiles(dir) {
  const results = [];
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTestFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".test.ts")) {
      results.push(path.relative(ROOT, fullPath).replace(/\\/g, "/"));
    }
  }
  return results;
}

const testFiles = collectTestFiles(SRC_DIR).sort();
if (testFiles.length === 0) {
  console.error("No *.test.ts files found under src/");
  process.exit(1);
}

const tsxCli = path.join(ROOT, "node_modules", "tsx", "dist", "cli.mjs");
const res = spawnSync(process.execPath, [tsxCli, "--test", ...testFiles], {
  stdio: "inherit",
  cwd: ROOT,
});

process.exit(res.status ?? 1);

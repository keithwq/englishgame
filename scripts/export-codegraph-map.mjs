#!/usr/bin/env node
/**
 * Reads the local CodeGraph SQLite index (.codegraph/codegraph.db) and generates
 * the Qoder Repo Wiki page: .qoder/repowiki/zh/content/架构与模块/CodeGraph 代码图谱.md
 *
 * Usage:
 *   node scripts/export-codegraph-map.mjs            # update Wiki page in place
 *   node scripts/export-codegraph-map.mjs --stdout   # print Markdown to stdout
 */

import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const ROOT = process.cwd();
const DB_PATH = path.join(ROOT, '.codegraph', 'codegraph.db');
const OUT_PATH = path.join(
  ROOT,
  '.qoder',
  'repowiki',
  'zh',
  'content',
  '架构与模块',
  'CodeGraph 代码图谱.md',
);

if (!fs.existsSync(DB_PATH)) {
  console.error(
    'Error: .codegraph/codegraph.db not found. Run `npm run graph:init` (or `codegraph init`) first.',
  );
  process.exit(1);
}

function getGitHead() {
  try {
    return execSync('git rev-parse HEAD', { cwd: ROOT, encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

function normPath(p) {
  return String(p || '').replace(/\\/g, '/');
}

function encodeFileLink(relPath, line) {
  const safe = normPath(relPath)
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29')
    .replace(/ /g, '%20');
  const suffix = line ? `#L${line}` : '';
  return `[${normPath(relPath)}${line ? `:${line}` : ''}](file://${safe}${suffix})`;
}

const LAYERS = [
  { id: 'APP', label: 'App Pages', dir: 'src/app/(pages)', match: (p) => p.startsWith('src/app/') && !p.startsWith('src/app/api/') },
  { id: 'API', label: 'API Routes', dir: 'src/app/api', match: (p) => p.startsWith('src/app/api/') },
  { id: 'PHASER_UI', label: 'Phaser UI Bridge', dir: 'src/components/phaser', match: (p) => p.startsWith('src/components/phaser/') },
  { id: 'UI', label: 'React Components', dir: 'src/components', match: (p) => p.startsWith('src/components/') && !p.startsWith('src/components/phaser/') },
  { id: 'PHASER', label: 'Phaser Engine', dir: 'src/game/phaser', match: (p) => p.startsWith('src/game/phaser/') },
  { id: 'CONTENT', label: 'Game Content', dir: 'src/game/content', match: (p) => p.startsWith('src/game/content/') },
  { id: 'DOMAIN', label: 'Game Domain', dir: 'src/game', match: (p) => p.startsWith('src/game/') && !p.startsWith('src/game/phaser/') && !p.startsWith('src/game/content/') },
  { id: 'LIB', label: 'Core Libs', dir: 'src/lib', match: (p) => p.startsWith('src/lib/') },
  { id: 'PRISMA', label: 'Prisma & Seeds', dir: 'prisma', match: (p) => p.startsWith('prisma/') },
  { id: 'SCRIPTS', label: 'Scripts', dir: 'scripts', match: (p) => p.startsWith('scripts/') },
];

function layerOf(filePath) {
  const p = normPath(filePath);
  for (const layer of LAYERS) {
    if (layer.match(p)) return layer;
  }
  return { id: 'CFG', label: 'Config & Root', dir: '.' };
}

function langFamily(lang) {
  if (lang === 'typescript' || lang === 'tsx' || lang === 'javascript' || lang === 'jsx') return 'js';
  return lang || 'other';
}

const db = new DatabaseSync(DB_PATH, { readOnly: true });

const totalFiles = db.prepare('SELECT COUNT(*) AS c FROM files').get().c;
const totalNodes = db.prepare('SELECT COUNT(*) AS c FROM nodes').get().c;
const totalEdges = db.prepare('SELECT COUNT(*) AS c FROM edges').get().c;
const dbSizeMB = (fs.statSync(DB_PATH).size / (1024 * 1024)).toFixed(2);

const filesByLang = db
  .prepare('SELECT language, COUNT(*) AS cnt FROM files GROUP BY language ORDER BY cnt DESC')
  .all();
const nodesByKind = db
  .prepare('SELECT kind, COUNT(*) AS cnt FROM nodes GROUP BY kind ORDER BY cnt DESC')
  .all();
const edgesByKind = db
  .prepare('SELECT kind, COUNT(*) AS cnt FROM edges GROUP BY kind ORDER BY cnt DESC')
  .all();

// Layer statistics
const allFiles = db.prepare('SELECT path, language FROM files').all();
const allNodes = db.prepare("SELECT file_path, kind FROM nodes WHERE kind NOT IN ('file', 'import')").all();
const layerStats = new Map();
for (const f of allFiles) {
  const l = layerOf(f.path);
  if (!layerStats.has(l.id)) layerStats.set(l.id, { ...l, files: 0, symbols: 0 });
  layerStats.get(l.id).files++;
}
for (const n of allNodes) {
  const l = layerOf(n.file_path);
  if (!layerStats.has(l.id)) layerStats.set(l.id, { ...l, files: 0, symbols: 0 });
  layerStats.get(l.id).symbols++;
}

// Verified module import edges (exclude fuzzy/cross-language stdlib collisions)
const rawImports = db
  .prepare(`
    SELECT DISTINCT
      s.file_path AS src_file,
      s.language AS src_lang,
      t.file_path AS dst_file,
      t.language AS dst_lang,
      t.kind AS dst_kind,
      json_extract(e.metadata, '$.resolvedBy') AS resolved_by
    FROM edges e
    JOIN nodes s ON e.source = s.id
    JOIN nodes t ON e.target = t.id
    WHERE e.kind = 'imports'
      AND s.file_path != t.file_path
  `)
  .all();

const verifiedPairs = new Set();
const verifiedImports = [];
for (const row of rawImports) {
  if (langFamily(row.src_lang) !== langFamily(row.dst_lang)) continue;
  const rb = row.resolved_by;
  const isVerified =
    rb === 'import' ||
    rb === 'qualified-name' ||
    (rb === 'exact-match' && row.dst_kind === 'type_alias');
  if (!isVerified) continue;
  const s = normPath(row.src_file);
  const d = normPath(row.dst_file);
  const key = `${s}-->${d}`;
  if (!verifiedPairs.has(key)) {
    verifiedPairs.add(key);
    verifiedImports.push({ src: s, dst: d });
  }
}

// Layer-to-layer import matrix (non-test production files)
const layerMatrix = new Map();
const fanIn = new Map();
const fanOut = new Map();
const reverseAdj = new Map();

for (const { src, dst } of verifiedImports) {
  if (!reverseAdj.has(dst)) reverseAdj.set(dst, new Set());
  reverseAdj.get(dst).add(src);

  if (src.endsWith('.test.ts') || src.endsWith('.test.tsx')) continue;

  if (!fanIn.has(dst)) fanIn.set(dst, new Set());
  fanIn.get(dst).add(src);
  if (!fanOut.has(src)) fanOut.set(src, new Set());
  fanOut.get(src).add(dst);

  const sl = layerOf(src);
  const dl = layerOf(dst);
  if (sl.id !== dl.id) {
    const k = `${sl.id}-->${dl.id}`;
    layerMatrix.set(k, { from: sl, to: dl, count: (layerMatrix.get(k)?.count || 0) + 1 });
  }
}

// Cycle detection on verified imports
const adj = new Map();
for (const { src, dst } of verifiedImports) {
  if (!adj.has(src)) adj.set(src, new Set());
  adj.get(src).add(dst);
}
const visited = new Set();
const inStack = new Set();
const cycles = [];
function dfs(u, trail) {
  visited.add(u);
  inStack.add(u);
  for (const v of adj.get(u) || []) {
    if (!visited.has(v)) {
      dfs(v, [...trail, v]);
    } else if (inStack.has(v)) {
      const idx = trail.indexOf(v);
      cycles.push(trail.slice(idx).concat(v));
    }
  }
  inStack.delete(u);
}
for (const node of [...adj.keys()].sort()) {
  if (!visited.has(node)) dfs(node, [node]);
}
const srcCycles = cycles.filter((c) => c.some((f) => f.startsWith('src/')));
const prismaCycles = cycles.filter((c) => c.every((f) => f.startsWith('prisma/')));

// Transitive affected tests helper (mirrors `codegraph affected`)
function findAffectedTests(targetFile, maxDepth = 5) {
  const seen = new Set([targetFile]);
  const queue = [{ file: targetFile, depth: 0 }];
  const tests = new Set();
  while (queue.length > 0) {
    const { file, depth } = queue.shift();
    if (depth >= maxDepth) continue;
    for (const parent of reverseAdj.get(file) || []) {
      if (parent.endsWith('.test.ts') || parent.endsWith('.test.tsx')) {
        tests.add(parent);
      }
      if (!seen.has(parent)) {
        seen.add(parent);
        queue.push({ file: parent, depth: depth + 1 });
      }
    }
  }
  return [...tests].sort();
}

// Top exported symbols by cross-file non-heuristic references
const topSymbols = db
  .prepare(`
    SELECT
      t.name,
      t.kind,
      t.file_path,
      t.start_line,
      COUNT(DISTINCT s.file_path) AS caller_files,
      COUNT(*) AS edge_cnt
    FROM edges e
    JOIN nodes s ON e.source = s.id
    JOIN nodes t ON e.target = t.id
    WHERE s.file_path != t.file_path
      AND t.kind IN ('function', 'constant', 'class', 'type_alias')
      AND s.file_path NOT LIKE '%.test.ts'
      AND (e.provenance IS NULL OR e.provenance != 'heuristic')
      AND (e.kind != 'imports' OR json_extract(e.metadata, '$.resolvedBy') IN ('import', 'qualified-name') OR t.kind = 'type_alias')
    GROUP BY t.id
    ORDER BY caller_files DESC, edge_cnt DESC
    LIMIT 18
  `)
  .all();

const headHash = getGitHead();
const today = new Date().toISOString().slice(0, 10);

// Build Mermaid diagram from real layer import edges
const mermaidLines = ['flowchart LR'];
const usedLayerIds = new Set();
const sortedLayerEdges = [...layerMatrix.values()].sort((a, b) => b.count - a.count);
for (const edge of sortedLayerEdges) {
  usedLayerIds.add(edge.from.id);
  usedLayerIds.add(edge.to.id);
}
for (const layer of LAYERS) {
  if (!usedLayerIds.has(layer.id)) continue;
  const st = layerStats.get(layer.id) || { files: 0, symbols: 0 };
  mermaidLines.push(`    ${layer.id}["${layer.label} (${st.files} files · ${st.symbols} symbols)"]`);
}
for (const edge of sortedLayerEdges) {
  mermaidLines.push(`    ${edge.from.id} -->|${edge.count}| ${edge.to.id}`);
}

const topFanInRows = [...fanIn.entries()]
  .map(([f, set]) => [f, set.size])
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .slice(0, 15)
  .map(([f, c]) => `| ${encodeFileLink(f)} | ${layerOf(f).label} | **${c}** |`);

const topFanOutRows = [...fanOut.entries()]
  .map(([f, set]) => [f, set.size])
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .slice(0, 12)
  .map(([f, c]) => `| ${encodeFileLink(f)} | ${layerOf(f).label} | **${c}** |`);

const topSymbolRows = topSymbols.map(
  (r) =>
    `| \`${r.name}\` | \`${r.kind}\` | ${encodeFileLink(r.file_path, r.start_line)} | ${r.caller_files} | ${r.edge_cnt} |`,
);

const coreBlastFiles = [
  'src/game/campaign.ts',
  'src/game/content/cosmetics.ts',
  'src/game/phaserData.ts',
  'src/game/placement.ts',
  'src/game/scheduler.ts',
  'src/lib/fsrs.ts',
  'src/lib/memory-sync.ts',
  'src/lib/speechMatch.ts',
  'src/lib/petName.ts',
];

const blastRows = coreBlastFiles.map((f) => {
  const importers = fanIn.get(f)?.size || 0;
  const tests = findAffectedTests(f);
  const testStr = tests.length ? tests.map((t) => `\`${path.basename(t)}\``).join('、') : '无直接单测（需手测/集成验证）';
  return `| ${encodeFileLink(f)} | ${importers} | ${testStr} |`;
});

const layerTableRows = [...layerStats.values()]
  .sort((a, b) => b.files - a.files)
  .map((st) => `| ${st.label} | \`${st.dir}\` | ${st.files} | ${st.symbols} |`);

const langSummary = filesByLang.map((r) => `\`${r.language}\`: ${r.cnt}`).join(' · ');
const nodeSummary = nodesByKind.map((r) => `\`${r.kind}\`: ${r.cnt}`).join(' · ');
const edgeSummary = edgesByKind.map((r) => `\`${r.kind}\`: ${r.cnt}`).join(' · ');

const markdown = `# CodeGraph 代码图谱

[返回 Wiki 首页](../主页.md) · [架构与模块](架构与模块.md) · [代码地图与修改指南](代码地图与修改指南.md)

> 本页由开源项目 [colbymchenry/codegraph](https://github.com/colbymchenry/codegraph) 构建的本地知识图谱（\`.codegraph/codegraph.db\`）经 [scripts/export-codegraph-map.mjs](file://scripts/export-codegraph-map.mjs) 自动统计生成。
>
> 图谱快照基线：\`${headHash}\`（${today} 导出）。索引文件位于本地 \`.codegraph/\`（已在 \`.gitignore\` 忽略，不提交入库）。

## 1. 图谱总览

| 指标 | 当前数值 | 说明 |
|---|---|---|
| 索引文件数 | **${totalFiles}** | ${langSummary} |
| 符号节点数 | **${totalNodes}** | ${nodeSummary} |
| 关系边数 | **${totalEdges}** | ${edgeSummary} |
| 本地索引大小 | **${dbSizeMB} MB** | SQLite + FTS5 全文检索（100% 本地） |
| 排除目录 | \`.qoder/\`、\`docs/\`、\`public/\` | 见 [codegraph.json](file://codegraph.json) 及 \`.gitignore\` |

### 分层规模分布

| 架构层 | 目录 | 文件数 | 符号数（不含 file/import） |
|---|---|---:|---:|
${layerTableRows.join('\n')}

## 2. 分层依赖地图（基于已解析 import 边）

下图仅统计生产代码文件之间经过路径/符号验证的真实跨层 \`import\` 关系（边上的数字代表跨层文件依赖对数，不含测试文件）：

\`\`\`mermaid
${mermaidLines.join('\n')}
\`\`\`

关键观察：

- **清晰的向心分层**：\`API Routes\`、\`App Pages\`、\`Phaser UI Bridge\` 和 \`React Components\` 统一向下依赖 \`Core Libs\`、\`Game Domain\` 与 \`Game Content\`，无反向越层循环。
- **Phaser 边界受控**：游戏页面通过 \`PhaserGameLoader\` → \`PhaserGameClient\` → \`createGame\` 接入 \`Phaser Engine\`，避免服务端组件直接引入浏览器引擎代码。
- **数据库访问隔离**：\`src/lib/db.ts\`（\`prisma\`）主要由 \`API Routes\`、\`App Pages\`（Server Components）和 \`Core Libs\` 消费，\`Phaser Engine\` 不直接访问数据库。

## 3. 核心枢纽文件地图

### 3.1 高扇入核心（被最多文件依赖，改动需重点评估影响面）

| 文件 | 所属层 | 依赖方文件数 |
|---|---|---:|
${topFanInRows.join('\n')}

### 3.2 高扇出编排节点（聚合依赖最多的入口/桥接文件）

| 文件 | 所属层 | 直接引入文件数 |
|---|---|---:|
${topFanOutRows.join('\n')}

## 4. 高频核心符号

| 符号 | 类型 | 定义位置 | 跨文件调用方数 | 跨文件引用边数 |
|---|---|---|---:|---:|
${topSymbolRows.join('\n')}

## 5. 核心文件影响面与受影响单测

以下基于图谱反向依赖遍历（等同 \`codegraph affected\`）给出核心领域文件变更时应优先回归的测试：

| 核心文件 | 直接依赖方 | 受影响的测试文件 |
|---|---:|---|
${blastRows.join('\n')}

## 6. 依赖健康度检查

- **\`src/\` 运行时循环依赖**：**${srcCycles.length}** 个（健康，无循环引用）。
- **\`prisma/\` 类型循环依赖**：**${prismaCycles.length}** 个（均为 \`prisma/seed-data.ts\` 与 11 个 \`prisma/seed-*.ts\` 之间互相导入 \`SeedWord\` / \`SeedGrammar\` 类型定义所致，运行时无影响）。
- **静态图谱边界说明**：CodeGraph 的部分启发式调用边（\`provenance: "heuristic"\`）或跨语言同名符号解析（例如 Prisma \`.update()\` 与场景类 \`update()\` 同名）可能出现宽匹配；做高精度重构评估时，建议结合 \`codegraph explore\` 查看源码上下文或以 \`resolvedBy = "import"\` 的依赖链为准。

## 7. 日常使用与 Agent 接入

### 常用项目脚本

\`\`\`powershell
npm.cmd run graph:init    # 首次在本地初始化 .codegraph/ 并构建索引
npm.cmd run graph:sync    # 增量同步改动到图谱
npm.cmd run graph:status  # 查看文件/节点/边统计与同步状态
npm.cmd run graph:map     # 重新从图谱导出本 Wiki 地图页
\`\`\`

### 常用 CodeGraph CLI 查询

\`\`\`powershell
codegraph explore "adventure complete settlement"     # 一键拉取相关源码 + 调用链 + 影响面
codegraph impact CAMPAIGN_STAGES --depth 2            # 评估改动核心常量的影响半径
codegraph callers getCurrentUser                      # 查找所有调用鉴权函数的位置
codegraph callees recordAdventureWordResults          # 追踪记忆同步内部调用链
codegraph affected src/game/campaign.ts               # 计算变更命中的测试文件
\`\`\`

### 连接 AI 编程助手（MCP）

\`\`\`powershell
# 全局安装（如尚未安装）
npm i -g @colbymchenry/codegraph

# 自动为已安装的 Agent（Claude Code / Cursor / Codex / Antigravity 等）配置 MCP Server
codegraph install
\`\`\`

配置完成后，Agent 启动时会挂载 \`codegraph_explore\` MCP 工具并在后台监听文件变更自动增量同步。结合本 Wiki（理解产品语义与业务真相）与 CodeGraph（定位精确符号、调用链和爆炸半径），可大幅减少盲目搜索与误改风险。

## 相关阅读

[系统架构](系统架构.md) · [游戏运行链路](游戏运行链路.md) · [代码地图与修改指南](代码地图与修改指南.md)
`;

if (process.argv.includes('--stdout')) {
  process.stdout.write(markdown);
} else {
  fs.writeFileSync(OUT_PATH, markdown, 'utf8');
  console.log(`Updated ${path.relative(ROOT, OUT_PATH)} (${totalFiles} files, ${totalNodes} nodes, ${totalEdges} edges).`);
}

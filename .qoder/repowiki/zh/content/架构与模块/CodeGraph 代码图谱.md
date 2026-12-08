# CodeGraph 代码图谱

[返回 Wiki 首页](../主页.md) · [架构与模块](架构与模块.md) · [代码地图与修改指南](代码地图与修改指南.md)

> 本页由开源项目 [colbymchenry/codegraph](https://github.com/colbymchenry/codegraph) 构建的本地知识图谱（`.codegraph/codegraph.db`）经 [scripts/export-codegraph-map.mjs](file://scripts/export-codegraph-map.mjs) 自动统计生成。
>
> 图谱快照基线：`6c59a9beebe278ca4bca075e4d07a62322d27327`（2026-12-08 导出）。索引文件位于本地 `.codegraph/`（已在 `.gitignore` 忽略，不提交入库）。

## 1. 图谱总览

| 指标 | 当前数值 | 说明 |
|---|---|---|
| 索引文件数 | **173** | `typescript`: 116 · `tsx`: 43 · `python`: 8 · `javascript`: 5 · `yaml`: 1 |
| 符号节点数 | **2818** | `property`: 852 · `import`: 679 · `function`: 515 · `constant`: 261 · `file`: 172 · `type_alias`: 145 · `method`: 114 · `variable`: 57 · `route`: 12 · `class`: 11 |
| 关系边数 | **7001** | `contains`: 2634 · `calls`: 2501 · `imports`: 1117 · `references`: 739 · `instantiates`: 10 |
| 本地索引大小 | **8.68 MB** | SQLite + FTS5 全文检索（100% 本地） |
| 排除目录 | `.qoder/`、`docs/`、`public/` | 见 [codegraph.json](file://codegraph.json) 及 `.gitignore` |

### 分层规模分布

| 架构层 | 目录 | 文件数 | 符号数（不含 file/import） |
|---|---|---:|---:|
| Core Libs | `src/lib` | 40 | 435 |
| API Routes | `src/app/api` | 31 | 86 |
| React Components | `src/components` | 21 | 150 |
| App Pages | `src/app/(pages)` | 16 | 37 |
| Game Domain | `src/game` | 16 | 399 |
| Prisma & Seeds | `prisma` | 14 | 68 |
| Scripts | `scripts` | 13 | 188 |
| Phaser Engine | `src/game/phaser` | 8 | 419 |
| Phaser UI Bridge | `src/components/phaser` | 6 | 74 |
| Config & Root | `.` | 5 | 5 |
| Game Content | `src/game/content` | 3 | 106 |

## 2. 分层依赖地图（基于已解析 import 边）

下图仅统计生产代码文件之间经过路径/符号验证的真实跨层 `import` 关系（边上的数字代表跨层文件依赖对数，不含测试文件）：

```mermaid
flowchart LR
    APP["App Pages (16 files · 37 symbols)"]
    API["API Routes (31 files · 86 symbols)"]
    PHASER_UI["Phaser UI Bridge (6 files · 74 symbols)"]
    UI["React Components (21 files · 150 symbols)"]
    PHASER["Phaser Engine (8 files · 419 symbols)"]
    CONTENT["Game Content (3 files · 106 symbols)"]
    DOMAIN["Game Domain (16 files · 399 symbols)"]
    LIB["Core Libs (40 files · 435 symbols)"]
    SCRIPTS["Scripts (13 files · 188 symbols)"]
    API -->|125| LIB
    APP -->|32| LIB
    UI -->|24| LIB
    PHASER_UI -->|20| LIB
    PHASER -->|16| DOMAIN
    APP -->|15| UI
    PHASER_UI -->|13| DOMAIN
    PHASER -->|9| LIB
    API -->|9| DOMAIN
    PHASER_UI -->|8| UI
    API -->|7| CONTENT
    PHASER -->|7| CONTENT
    APP -->|7| DOMAIN
    UI -->|7| DOMAIN
    UI -->|5| CONTENT
    PHASER_UI -->|4| CONTENT
    APP -->|4| CONTENT
    SCRIPTS -->|3| LIB
    LIB -->|2| DOMAIN
    DOMAIN -->|2| CONTENT
    PHASER_UI -->|2| PHASER
    DOMAIN -->|1| LIB
    APP -->|1| PHASER_UI
    LIB -->|1| CONTENT
    SCRIPTS -->|1| DOMAIN
    CFG -->|1| LIB
```

关键观察：

- **清晰的向心分层**：`API Routes`、`App Pages`、`Phaser UI Bridge` 和 `React Components` 统一向下依赖 `Core Libs`、`Game Domain` 与 `Game Content`，无反向越层循环。
- **Phaser 边界受控**：游戏页面通过 `PhaserGameLoader` → `PhaserGameClient` → `createGame` 接入 `Phaser Engine`，避免服务端组件直接引入浏览器引擎代码。
- **数据库访问隔离**：`src/lib/db.ts`（`prisma`）主要由 `API Routes`、`App Pages`（Server Components）和 `Core Libs` 消费，`Phaser Engine` 不直接访问数据库。

## 3. 核心枢纽文件地图

### 3.1 高扇入核心（被最多文件依赖，改动需重点评估影响面）

| 文件 | 所属层 | 依赖方文件数 |
|---|---|---:|
| [src/lib/auth.ts](file://src/lib/auth.ts) | Core Libs | **40** |
| [src/lib/db.ts](file://src/lib/db.ts) | Core Libs | **36** |
| [src/game/content/cosmetics.ts](file://src/game/content/cosmetics.ts) | Game Content | **29** |
| [src/lib/api.ts](file://src/lib/api.ts) | Core Libs | **29** |
| [src/game/campaign.ts](file://src/game/campaign.ts) | Game Domain | **26** |
| [src/lib/gamification.ts](file://src/lib/gamification.ts) | Core Libs | **22** |
| [src/lib/basePath.ts](file://src/lib/basePath.ts) | Core Libs | **18** |
| [src/game/phaserData.ts](file://src/game/phaserData.ts) | Game Domain | **15** |
| [prisma/seed-data.ts](file://prisma/seed-data.ts) | Prisma & Seeds | **13** |
| [src/lib/gameSettings.ts](file://src/lib/gameSettings.ts) | Core Libs | **12** |
| [src/components/game/GameIcons.tsx](file://src/components/game/GameIcons.tsx) | React Components | **10** |
| [src/lib/membership.ts](file://src/lib/membership.ts) | Core Libs | **10** |
| [src/lib/rateLimit.ts](file://src/lib/rateLimit.ts) | Core Libs | **8** |
| [src/lib/sfx.ts](file://src/lib/sfx.ts) | Core Libs | **8** |
| [src/lib/tts.ts](file://src/lib/tts.ts) | Core Libs | **7** |

### 3.2 高扇出编排节点（聚合依赖最多的入口/桥接文件）

| 文件 | 所属层 | 直接引入文件数 |
|---|---|---:|
| [src/components/phaser/PhaserGameClient.tsx](file://src/components/phaser/PhaserGameClient.tsx) | Phaser UI Bridge | **23** |
| [src/app/(app)/profile/page.tsx](file://src/app/%28app%29/profile/page.tsx) | App Pages | **13** |
| [prisma/seed-data.ts](file://prisma/seed-data.ts) | Prisma & Seeds | **11** |
| [src/app/api/adventure/complete/route.ts](file://src/app/api/adventure/complete/route.ts) | API Routes | **11** |
| [src/components/onboarding/OnboardingFlow.tsx](file://src/components/onboarding/OnboardingFlow.tsx) | React Components | **11** |
| [src/components/phaser/TitleScreenOverlay.tsx](file://src/components/phaser/TitleScreenOverlay.tsx) | Phaser UI Bridge | **11** |
| [src/app/(app)/play/page.tsx](file://src/app/%28app%29/play/page.tsx) | App Pages | **9** |
| [src/game/phaser/BeeEncounterScene.ts](file://src/game/phaser/BeeEncounterScene.ts) | Phaser Engine | **9** |
| [src/game/phaser/createGame.ts](file://src/game/phaser/createGame.ts) | Phaser Engine | **9** |
| [src/components/codex/CodexClient.tsx](file://src/components/codex/CodexClient.tsx) | React Components | **8** |
| [src/game/phaser/WorldMapScene.ts](file://src/game/phaser/WorldMapScene.ts) | Phaser Engine | **8** |
| [src/app/(app)/collection/page.tsx](file://src/app/%28app%29/collection/page.tsx) | App Pages | **7** |

## 4. 高频核心符号

| 符号 | 类型 | 定义位置 | 跨文件调用方数 | 跨文件引用边数 |
|---|---|---|---:|---:|
| `getCurrentUser` | `function` | [src/lib/auth.ts:99](file://src/lib/auth.ts#L99) | 36 | 72 |
| `prisma` | `constant` | [src/lib/db.ts:8](file://src/lib/db.ts#L8) | 36 | 44 |
| `ok` | `function` | [src/lib/api.ts:3](file://src/lib/api.ts#L3) | 29 | 67 |
| `fail` | `function` | [src/lib/api.ts:7](file://src/lib/api.ts#L7) | 26 | 130 |
| `withBasePath` | `function` | [src/lib/basePath.ts:4](file://src/lib/basePath.ts#L4) | 18 | 59 |
| `readJson` | `function` | [src/lib/api.ts:11](file://src/lib/api.ts#L11) | 18 | 18 |
| `ensurePet` | `function` | [src/lib/gamification.ts:144](file://src/lib/gamification.ts#L144) | 17 | 35 |
| `AgeTier` | `type_alias` | [src/game/campaign.ts:16](file://src/game/campaign.ts#L16) | 12 | 38 |
| `SeedWord` | `type_alias` | [prisma/seed-data.ts:13](file://prisma/seed-data.ts#L13) | 12 | 23 |
| `AGE_TIER_META` | `constant` | [src/game/campaign.ts:125](file://src/game/campaign.ts#L125) | 12 | 12 |
| `SeedGrammar` | `type_alias` | [prisma/seed-data.ts:23](file://prisma/seed-data.ts#L23) | 11 | 22 |
| `EquippedCosmetics` | `type_alias` | [src/game/content/cosmetics.ts:351](file://src/game/content/cosmetics.ts#L351) | 11 | 20 |
| `VoiceLanguage` | `type_alias` | [src/lib/gameSettings.ts:5](file://src/lib/gameSettings.ts#L5) | 10 | 23 |
| `resolveAgeTier` | `function` | [src/game/campaign.ts:240](file://src/game/campaign.ts#L240) | 9 | 21 |
| `petSpeciesDef` | `function` | [src/game/content/cosmetics.ts:307](file://src/game/content/cosmetics.ts#L307) | 9 | 21 |
| `rateLimitResponse` | `function` | [src/lib/rateLimit.ts:96](file://src/lib/rateLimit.ts#L96) | 8 | 16 |
| `findCampaignStage` | `function` | [src/game/campaign.ts:1164](file://src/game/campaign.ts#L1164) | 7 | 22 |
| `WeakWordSeed` | `type_alias` | [src/game/campaign.ts:96](file://src/game/campaign.ts#L96) | 7 | 15 |

## 5. 核心文件影响面与受影响单测

以下基于图谱反向依赖遍历（等同 `codegraph affected`）给出核心领域文件变更时应优先回归的测试：

| 核心文件 | 直接依赖方 | 受影响的测试文件 |
|---|---:|---|
| [src/game/campaign.ts](file://src/game/campaign.ts) | 26 | `assets.test.ts`、`campaign.test.ts`、`chapterTwo.test.ts`、`cosmetics.test.ts`、`dailyTrial.test.ts`、`ieltsWordbank.test.ts`、`phaserData.test.ts`、`spellHint.test.ts` |
| [src/game/content/cosmetics.ts](file://src/game/content/cosmetics.ts) | 29 | `assets.test.ts`、`cosmetics.test.ts`、`phaserData.test.ts` |
| [src/game/phaserData.ts](file://src/game/phaserData.ts) | 15 | `assets.test.ts`、`phaserData.test.ts` |
| [src/game/placement.ts](file://src/game/placement.ts) | 6 | `campaign.test.ts`、`placement.test.ts` |
| [src/game/scheduler.ts](file://src/game/scheduler.ts) | 2 | `chapterTwo.test.ts`、`dailyTrial.test.ts`、`ieltsWordbank.test.ts`、`scheduler.test.ts` |
| [src/lib/fsrs.ts](file://src/lib/fsrs.ts) | 3 | `memory-sync.test.ts` |
| [src/lib/memory-sync.ts](file://src/lib/memory-sync.ts) | 2 | `memory-sync.test.ts` |
| [src/lib/speechMatch.ts](file://src/lib/speechMatch.ts) | 1 | `speechMatch.test.ts` |
| [src/lib/petName.ts](file://src/lib/petName.ts) | 6 | `petName.test.ts` |

## 6. 依赖健康度检查

- **`src/` 运行时循环依赖**：**0** 个（健康，无循环引用）。
- **`prisma/` 类型循环依赖**：**11** 个（均为 `prisma/seed-data.ts` 与 11 个 `prisma/seed-*.ts` 之间互相导入 `SeedWord` / `SeedGrammar` 类型定义所致，运行时无影响）。
- **静态图谱边界说明**：CodeGraph 的部分启发式调用边（`provenance: "heuristic"`）或跨语言同名符号解析（例如 Prisma `.update()` 与场景类 `update()` 同名）可能出现宽匹配；做高精度重构评估时，建议结合 `codegraph explore` 查看源码上下文或以 `resolvedBy = "import"` 的依赖链为准。

## 7. 日常使用与 Agent 接入

### 常用项目脚本

```powershell
npm.cmd run graph:init    # 首次在本地初始化 .codegraph/ 并构建索引
npm.cmd run graph:sync    # 增量同步改动到图谱
npm.cmd run graph:status  # 查看文件/节点/边统计与同步状态
npm.cmd run graph:map     # 重新从图谱导出本 Wiki 地图页
```

### 常用 CodeGraph CLI 查询

```powershell
codegraph explore "adventure complete settlement"     # 一键拉取相关源码 + 调用链 + 影响面
codegraph impact CAMPAIGN_STAGES --depth 2            # 评估改动核心常量的影响半径
codegraph callers getCurrentUser                      # 查找所有调用鉴权函数的位置
codegraph callees recordAdventureWordResults          # 追踪记忆同步内部调用链
codegraph affected src/game/campaign.ts               # 计算变更命中的测试文件
```

### 连接 AI 编程助手（MCP）

```powershell
# 全局安装（如尚未安装）
npm i -g @colbymchenry/codegraph

# 自动为已安装的 Agent（Claude Code / Cursor / Codex / Antigravity 等）配置 MCP Server
codegraph install
```

配置完成后，Agent 启动时会挂载 `codegraph_explore` MCP 工具并在后台监听文件变更自动增量同步。结合本 Wiki（理解产品语义与业务真相）与 CodeGraph（定位精确符号、调用链和爆炸半径），可大幅减少盲目搜索与误改风险。

## 相关阅读

[系统架构](系统架构.md) · [游戏运行链路](游戏运行链路.md) · [代码地图与修改指南](代码地图与修改指南.md)

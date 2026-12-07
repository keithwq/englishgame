# CodeGraph 代码图谱

[返回 Wiki 首页](../主页.md) · [架构与模块](架构与模块.md) · [代码地图与修改指南](代码地图与修改指南.md)

> 本页由开源项目 [colbymchenry/codegraph](https://github.com/colbymchenry/codegraph) 构建的本地知识图谱（`.codegraph/codegraph.db`）经 [scripts/export-codegraph-map.mjs](file://scripts/export-codegraph-map.mjs) 自动统计生成。
>
> 图谱快照基线：`ea4596a584392ce63462523ec59eb943450fa18b`（2026-12-07 导出）。索引文件位于本地 `.codegraph/`（已在 `.gitignore` 忽略，不提交入库）。

## 1. 图谱总览

| 指标 | 当前数值 | 说明 |
|---|---|---|
| 索引文件数 | **126** | `typescript`: 81 · `tsx`: 34 · `python`: 7 · `javascript`: 3 · `yaml`: 1 |
| 符号节点数 | **2087** | `property`: 654 · `import`: 475 · `function`: 355 · `constant`: 216 · `file`: 125 · `type_alias`: 111 · `method`: 94 · `variable`: 43 · `route`: 8 · `class`: 6 |
| 关系边数 | **5026** | `contains`: 1954 · `calls`: 1734 · `imports`: 767 · `references`: 568 · `instantiates`: 3 |
| 本地索引大小 | **5.66 MB** | SQLite + FTS5 全文检索（100% 本地） |
| 排除目录 | `.qoder/`、`docs/`、`public/` | 见 [codegraph.json](file://codegraph.json) 及 `.gitignore` |

### 分层规模分布

| 架构层 | 目录 | 文件数 | 符号数（不含 file/import） |
|---|---|---:|---:|
| API Routes | `src/app/api` | 24 | 75 |
| Core Libs | `src/lib` | 23 | 246 |
| React Components | `src/components` | 17 | 122 |
| Prisma & Seeds | `prisma` | 14 | 66 |
| App Pages | `src/app/(pages)` | 11 | 25 |
| Scripts | `scripts` | 8 | 123 |
| Game Domain | `src/game` | 8 | 275 |
| Phaser Engine | `src/game/phaser` | 8 | 381 |
| Phaser UI Bridge | `src/components/phaser` | 6 | 68 |
| Config & Root | `.` | 4 | 4 |
| Game Content | `src/game/content` | 3 | 102 |

## 2. 分层依赖地图（基于已解析 import 边）

下图仅统计生产代码文件之间经过路径/符号验证的真实跨层 `import` 关系（边上的数字代表跨层文件依赖对数，不含测试文件）：

```mermaid
flowchart LR
    APP["App Pages (11 files · 25 symbols)"]
    API["API Routes (24 files · 75 symbols)"]
    PHASER_UI["Phaser UI Bridge (6 files · 68 symbols)"]
    UI["React Components (17 files · 122 symbols)"]
    PHASER["Phaser Engine (8 files · 381 symbols)"]
    CONTENT["Game Content (3 files · 102 symbols)"]
    DOMAIN["Game Domain (8 files · 275 symbols)"]
    LIB["Core Libs (23 files · 246 symbols)"]
    API -->|86| LIB
    APP -->|22| LIB
    PHASER_UI -->|18| LIB
    UI -->|15| LIB
    PHASER -->|12| DOMAIN
    APP -->|10| UI
    PHASER -->|9| LIB
    PHASER_UI -->|8| DOMAIN
    APP -->|7| DOMAIN
    API -->|7| CONTENT
    PHASER -->|7| CONTENT
    UI -->|6| DOMAIN
    UI -->|5| CONTENT
    PHASER_UI -->|5| UI
    APP -->|4| CONTENT
    PHASER_UI -->|4| CONTENT
    PHASER_UI -->|2| PHASER
    LIB -->|2| DOMAIN
    APP -->|1| PHASER_UI
    API -->|1| DOMAIN
    DOMAIN -->|1| CONTENT
    LIB -->|1| CONTENT
```

关键观察：

- **清晰的向心分层**：`API Routes`、`App Pages`、`Phaser UI Bridge` 和 `React Components` 统一向下依赖 `Core Libs`、`Game Domain` 与 `Game Content`，无反向越层循环。
- **Phaser 边界受控**：游戏页面通过 `PhaserGameLoader` → `PhaserGameClient` → `createGame` 接入 `Phaser Engine`，避免服务端组件直接引入浏览器引擎代码。
- **数据库访问隔离**：`src/lib/db.ts`（`prisma`）主要由 `API Routes`、`App Pages`（Server Components）和 `Core Libs` 消费，`Phaser Engine` 不直接访问数据库。

## 3. 核心枢纽文件地图

### 3.1 高扇入核心（被最多文件依赖，改动需重点评估影响面）

| 文件 | 所属层 | 依赖方文件数 |
|---|---|---:|
| [src/lib/auth.ts](file://src/lib/auth.ts) | Core Libs | **30** |
| [src/game/content/cosmetics.ts](file://src/game/content/cosmetics.ts) | Game Content | **28** |
| [src/lib/db.ts](file://src/lib/db.ts) | Core Libs | **28** |
| [src/lib/api.ts](file://src/lib/api.ts) | Core Libs | **23** |
| [src/lib/gamification.ts](file://src/lib/gamification.ts) | Core Libs | **19** |
| [src/game/campaign.ts](file://src/game/campaign.ts) | Game Domain | **18** |
| [src/lib/basePath.ts](file://src/lib/basePath.ts) | Core Libs | **15** |
| [prisma/seed-data.ts](file://prisma/seed-data.ts) | Prisma & Seeds | **13** |
| [src/game/phaserData.ts](file://src/game/phaserData.ts) | Game Domain | **12** |
| [src/lib/gameSettings.ts](file://src/lib/gameSettings.ts) | Core Libs | **10** |
| [src/components/game/GameIcons.tsx](file://src/components/game/GameIcons.tsx) | React Components | **9** |
| [src/lib/sfx.ts](file://src/lib/sfx.ts) | Core Libs | **8** |
| [src/lib/tts.ts](file://src/lib/tts.ts) | Core Libs | **7** |
| [src/components/game/PetAvatar.tsx](file://src/components/game/PetAvatar.tsx) | React Components | **6** |
| [src/game/phaser/eventBus.ts](file://src/game/phaser/eventBus.ts) | Phaser Engine | **6** |

### 3.2 高扇出编排节点（聚合依赖最多的入口/桥接文件）

| 文件 | 所属层 | 直接引入文件数 |
|---|---|---:|
| [src/components/phaser/PhaserGameClient.tsx](file://src/components/phaser/PhaserGameClient.tsx) | Phaser UI Bridge | **18** |
| [prisma/seed-data.ts](file://prisma/seed-data.ts) | Prisma & Seeds | **11** |
| [src/components/onboarding/OnboardingFlow.tsx](file://src/components/onboarding/OnboardingFlow.tsx) | React Components | **10** |
| [src/components/phaser/TitleScreenOverlay.tsx](file://src/components/phaser/TitleScreenOverlay.tsx) | Phaser UI Bridge | **10** |
| [src/app/(app)/profile/page.tsx](file://src/app/%28app%29/profile/page.tsx) | App Pages | **9** |
| [src/game/phaser/createGame.ts](file://src/game/phaser/createGame.ts) | Phaser Engine | **9** |
| [src/app/(app)/play/page.tsx](file://src/app/%28app%29/play/page.tsx) | App Pages | **8** |
| [src/app/api/adventure/complete/route.ts](file://src/app/api/adventure/complete/route.ts) | API Routes | **8** |
| [src/game/phaser/WorldMapScene.ts](file://src/game/phaser/WorldMapScene.ts) | Phaser Engine | **8** |
| [src/app/(app)/collection/page.tsx](file://src/app/%28app%29/collection/page.tsx) | App Pages | **7** |
| [src/components/codex/CodexClient.tsx](file://src/components/codex/CodexClient.tsx) | React Components | **7** |
| [src/game/phaser/BeeEncounterScene.ts](file://src/game/phaser/BeeEncounterScene.ts) | Phaser Engine | **7** |

## 4. 高频核心符号

| 符号 | 类型 | 定义位置 | 跨文件调用方数 | 跨文件引用边数 |
|---|---|---|---:|---:|
| `prisma` | `constant` | [src/lib/db.ts:8](file://src/lib/db.ts#L8) | 28 | 33 |
| `getCurrentUser` | `function` | [src/lib/auth.ts:64](file://src/lib/auth.ts#L64) | 26 | 52 |
| `ok` | `function` | [src/lib/api.ts:3](file://src/lib/api.ts#L3) | 23 | 50 |
| `fail` | `function` | [src/lib/api.ts:7](file://src/lib/api.ts#L7) | 20 | 94 |
| `withBasePath` | `function` | [src/lib/basePath.ts:4](file://src/lib/basePath.ts#L4) | 15 | 41 |
| `ensurePet` | `function` | [src/lib/gamification.ts:144](file://src/lib/gamification.ts#L144) | 15 | 30 |
| `readJson` | `function` | [src/lib/api.ts:11](file://src/lib/api.ts#L11) | 15 | 15 |
| `SeedWord` | `type_alias` | [prisma/seed-data.ts:13](file://prisma/seed-data.ts#L13) | 12 | 23 |
| `SeedGrammar` | `type_alias` | [prisma/seed-data.ts:22](file://prisma/seed-data.ts#L22) | 11 | 22 |
| `EquippedCosmetics` | `type_alias` | [src/game/content/cosmetics.ts:329](file://src/game/content/cosmetics.ts#L329) | 11 | 20 |
| `AGE_TIER_META` | `constant` | [src/game/campaign.ts:118](file://src/game/campaign.ts#L118) | 10 | 10 |
| `AgeTier` | `type_alias` | [src/game/campaign.ts:16](file://src/game/campaign.ts#L16) | 9 | 24 |
| `VoiceLanguage` | `type_alias` | [src/lib/gameSettings.ts:4](file://src/lib/gameSettings.ts#L4) | 9 | 21 |
| `petSpeciesDef` | `function` | [src/game/content/cosmetics.ts:307](file://src/game/content/cosmetics.ts#L307) | 8 | 18 |
| `findCampaignStage` | `function` | [src/game/campaign.ts:1145](file://src/game/campaign.ts#L1145) | 7 | 22 |
| `WeakWordSeed` | `type_alias` | [src/game/campaign.ts:89](file://src/game/campaign.ts#L89) | 7 | 15 |
| `parseEquippedCosmetics` | `function` | [src/game/content/cosmetics.ts:510](file://src/game/content/cosmetics.ts#L510) | 7 | 14 |
| `parseUnlockedSpecies` | `function` | [src/game/content/cosmetics.ts:501](file://src/game/content/cosmetics.ts#L501) | 7 | 14 |

## 5. 核心文件影响面与受影响单测

以下基于图谱反向依赖遍历（等同 `codegraph affected`）给出核心领域文件变更时应优先回归的测试：

| 核心文件 | 直接依赖方 | 受影响的测试文件 |
|---|---:|---|
| [src/game/campaign.ts](file://src/game/campaign.ts) | 18 | `campaign.test.ts`、`cosmetics.test.ts`、`phaserData.test.ts` |
| [src/game/content/cosmetics.ts](file://src/game/content/cosmetics.ts) | 28 | `cosmetics.test.ts` |
| [src/game/phaserData.ts](file://src/game/phaserData.ts) | 12 | `phaserData.test.ts` |
| [src/game/placement.ts](file://src/game/placement.ts) | 6 | `campaign.test.ts`、`placement.test.ts` |
| [src/game/scheduler.ts](file://src/game/scheduler.ts) | 1 | `scheduler.test.ts` |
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

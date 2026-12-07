# 语宠闯关 · 星语编年史

面向中小学生的英语学习 RPG：语灵陪伴、分龄剧情、识词/拼写、弹幕复习、逻辑反驳、FSRS 间隔记忆、图鉴与装扮。

## 项目 Wiki

完整项目文档位于 [.qoder/repowiki/zh/content/主页.md](.qoder/repowiki/zh/content/主页.md)，涵盖：

- 产品玩法与页面导航；
- Next.js + Phaser + Prisma 架构和完整游戏调用链；
- 11 门课程、12,175 个源词条及数据同步；
- FSRS 复习、奖励、宠物与装扮；
- API、鉴权、语音、环境变量、Docker 部署和故障排查；
- 历史 SPEC / 审计 / SDD 资料索引。

Qoder 可按其 Repo Wiki 的导入功能读取 `.qoder/repowiki`；其他 Markdown 阅读器可直接从上述主页开始。

## CodeGraph 代码图谱

本项目集成了开源 [colbymchenry/codegraph](https://github.com/colbymchenry/codegraph) 为代码仓库构建本地符号与依赖知识图谱，并将分层依赖地图同步输出到 [.qoder/repowiki/zh/content/架构与模块/CodeGraph 代码图谱.md](.qoder/repowiki/zh/content/架构与模块/CodeGraph%20代码图谱.md)。

```powershell
# 首次安装全局 CLI（如尚未安装）
npm i -g @colbymchenry/codegraph

# 在本项目初始化/同步本地图谱并导出 Wiki 地图页
npm.cmd run graph:init
npm.cmd run graph:status
npm.cmd run graph:map

# 常用查询示例
codegraph explore "adventure complete settlement"
codegraph impact CAMPAIGN_STAGES --depth 2
codegraph affected src/game/campaign.ts
```

> 本地索引位于 `.codegraph/`（已在 `.gitignore` 忽略），排除目录配置见 `codegraph.json`。如需在 Claude Code / Cursor / Codex / Antigravity 等 AI 助手中启用 MCP 实时查询，可执行 `codegraph install`。

## OpenCodeReview 代码审查

本项目已接入阿里开源 [alibaba/open-code-review](https://github.com/alibaba/open-code-review)（`ocr`），并在 [.opencodereview/rule.json](.opencodereview/rule.json) 中配置了针对 Next.js API、Phaser、FSRS 与 Prisma 的定制审查规则，详见 [.qoder/repowiki/zh/content/开发与运维/OpenCodeReview 代码审查.md](.qoder/repowiki/zh/content/开发与运维/OpenCodeReview%20代码审查.md)。

```powershell
# 预览当前改动中的待审文件与排除项（Delegation 模式，无需单独配 API Key）
npm.cmd run review:preview

# 查看某文件命中的项目 + 系统审查规则
ocr rules check src/app/api/adventure/complete/route.ts

# 原生模式（首次使用需先执行 ocr config provider 与 ocr config model）
npm.cmd run review:diff
npm.cmd run review:scan
npm.cmd run review:viewer
```

## 本地开发

要求 Node.js 20+、npm；语音功能另需 Python 与相应依赖。

```powershell
npm.cmd ci
Copy-Item .env.example .env
npx.cmd prisma generate
npx.cmd prisma db push
```

全新空库可执行：

```powershell
npm.cmd run db:seed
```

已有学习记录时，更新课程/词库请优先使用非破坏性同步：

```powershell
npm.cmd run db:sync
```

然后启动：

```powershell
npm.cmd run dev
```

打开 [http://localhost:3000](http://localhost:3000)。本地默认使用 SQLite，数据库位于 `prisma/dev.db`。

> `db:seed` 会删除并重建课程、单词和语法题，可能影响关联学习记录；已有玩家数据时不要直接执行。操作前请备份。

## 验证

```powershell
npm.cmd test
npm.cmd run lint
npm.cmd run build
```

## 技术栈

Next.js 16 App Router · React 19 · TypeScript · Phaser 4 · Prisma 6 · ts-fsrs · Tailwind CSS 4 · SQLite/PostgreSQL · Docker。

修改 Next.js 相关代码前，请先阅读 `node_modules/next/dist/docs/` 中对应版本的指南。

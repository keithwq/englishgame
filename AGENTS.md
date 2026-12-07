<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## 项目 Wiki 优先入口

- 开始理解项目、定位模块或评估改动影响时，先读 `.qoder/repowiki/zh/content/主页.md`，再按主题查阅对应分册。
- Wiki 记录当前实现；`docs/superpowers/` 与 `.superpowers/sdd/` 中的方案、审计和任务报告属于历史资料，不能直接视为已完成功能。
- 当前主线由 `src/game/campaign.ts` 的 `CAMPAIGN_STAGES` 与 `UserNodeProgress` 驱动；`Stage / StageProgress` 是保留的旧结构。
- 课程词库规模必须以真实考纲/教材和数据源为准，禁止套用固定 250–300 词上限；`frequency` 只是排序字段。
- 修改影响玩法、课程、数据模型、API、配置或部署的功能后，同步更新对应 Wiki 页面与 `meta/repowiki-metadata.json`，并在页面顶部/维护记录中注明基线变化。
- 不把 `.env`、数据库、玩家数据、密钥、`.cache` 或 `data/dict` 写入 Wiki。

## CodeGraph 代码图谱

- 本项目已接入开源 [`colbymchenry/codegraph`](https://github.com/colbymchenry/codegraph)，本地索引位于 `.codegraph/codegraph.db`（已加入 `.gitignore`，不提交），排除规则见 `codegraph.json`。
- 查调用链、影响半径、跨文件依赖或受影响测试时，优先使用 `codegraph explore <query>`、`codegraph impact <symbol>`、`codegraph callers <symbol>`、`codegraph affected <files>`（或已连接的 `codegraph_explore` MCP 工具）。
- 结构性改动后，运行 `npm.cmd run graph:sync` 与 `npm.cmd run graph:map` 刷新 `.qoder/repowiki/zh/content/架构与模块/CodeGraph 代码图谱.md`。

## OpenCodeReview 代码审查

- 本项目已接入阿里开源 [`alibaba/open-code-review`](https://github.com/alibaba/open-code-review)（CLI：`ocr`），项目级审查规则位于 `.opencodereview/rule.json`。
- 做代码审查时（尤其无需额外 API Key 的 Delegation 模式），先运行 `ocr delegate preview` 获取确定性待审文件列表，再运行 `ocr delegate rule <files...>` 拉取合并后的系统规则与项目规则，结合 `git diff` 逐文件给出行级审查意见。
- 若用户已通过 `ocr config provider` / `ocr config model` 配置了独立模型，也可直接运行 `npm.cmd run review:diff` 或 `npm.cmd run review:scan`。

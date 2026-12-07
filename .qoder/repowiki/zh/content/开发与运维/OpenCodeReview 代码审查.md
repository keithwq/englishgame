# OpenCodeReview 代码审查

[返回 Wiki 首页](../主页.md) · [开发与运维](开发与运维.md) · [构建、测试与部署](构建、测试与部署.md)

> 本项目已接入阿里巴巴开源的 AI 代码审查工具 [alibaba/open-code-review](https://github.com/alibaba/open-code-review)（包名 `@alibaba-group/open-code-review`，CLI 命令 `ocr`），采用“确定性工程选文件与规则匹配 × LLM Agent 深度审查”的混合架构。

## 1. 两种运行模式

| 模式 | 谁来推理 | 是否需要单独配 API Key | 适用场景 |
|---|---|---|---|
| **Delegation 委派模式** | 你当前正在用的 AI 编程助手（Antigravity / Claude Code / Cursor / Codex 等） | **不需要**（直接复用宿主 Agent 的模型） | 日常在 IDE/Agent 中随时做变更审查，零额外配置 |
| **Native 原生模式** | `ocr` 自带审查流水线与独立模型端点 | 需要（运行一次 `ocr config provider` & `ocr config model`） | 终端独立跑 diff 审查、全目录扫描（`ocr scan`）、CI 流水线或 WebUI 回放（`ocr viewer`） |

## 2. 项目定制规则（`.opencodereview/rule.json`）

项目根目录已配置 [.opencodereview/rule.json](file://.opencodereview/rule.json)，`ocr` 会自动加载并与系统内置规则合并（`merge_system_rule: true`）：

| 路径匹配规则 | 审查重点 |
|---|---|
| `src/app/api/**/*.ts` | 鉴权 `getCurrentUser()`、`ok()`/`fail()` 与 Zod 校验、服务端可信边界、防写旧 `Stage` 表、多步写入一致性、防泄露敏感信息 |
| `src/game/phaser/**/*.ts` | `eventBus.ts` 类型契约、`shutdown`/`destroy` 监听与计时器清理、禁止直连 Prisma、`update()` 高频性能 |
| `src/components/phaser/**/*.tsx` | 仅客户端 `ssr: false` 加载、组件卸载清理 `GameBridge` 与 TTS 语音、结算失败态与 `router.refresh()` 同步 |
| `src/game/**/*.ts` | 纯领域函数无 Prisma/DOM 副作用、`CAMPAIGN_STAGES` 主线不变量、禁止硬编码 250–300 词上限、4 档分龄不串档 |
| `src/lib/**/*.ts` | FSRS `reviveCard` 旧日期兼容、`httpOnly` Cookie 与 `withBasePath`、Python 子进程（TTS/ASR）安全 |
| `prisma/**/*.{ts,prisma}` | SQLite/PostgreSQL 双兼容、`sync-courses.ts` 保持非破坏性、词数来自真实数据源 |

排除目录：`.qoder/**`、`.codegraph/**`、`docs/**`、`data/**`、`public/**`、`src/generated/**`、`package-lock.json`、临时 PDF/解析产物。

## 3. 常用命令

### 项目 npm 脚本（见 [package.json](file://package.json)）

```powershell
npm.cmd run review:preview   # Delegation 预览：列出当前改动中待审文件与排除原因（无需 API Key）
npm.cmd run review:diff      # Native 审查当前工作区全部改动（需先配模型）
npm.cmd run review:scan      # Native 全量扫描 src/ 目录
npm.cmd run review:viewer    # 启动本地 WebUI 回放历史审查会话
```

### 常用 `ocr` CLI 命令

```powershell
# 1. 验证规则命中（无需 LLM）
ocr rules check src/app/api/adventure/complete/route.ts

# 2. Delegation 委派模式（给 AI 助手提供精确范围和规则，无需单独 API Key）
ocr delegate preview
ocr delegate rule src/app/api/adventure/complete/route.ts src/game/campaign.ts

# 3. Native 模式首次配置模型端点（支持 OpenAI / Anthropic / 自定义网关）
ocr config provider
ocr config model
ocr llm test

# 4. 审查指定提交或分支差异
ocr review --commit HEAD
ocr review --from master --format json --output review-result.json
```

### 可选：安装官方 Agent Skills

如需为 Antigravity / Claude Code / Cursor / Codex 安装官方可移植技能（`open-code-review` 与 `open-code-review-delegate`）：

```powershell
npx skills add alibaba/open-code-review
```

## 4. 与 Repo Wiki、CodeGraph 的协同方式

- **Repo Wiki（`.qoder/repowiki/zh/`）**：提供产品语义、架构边界与历史决策背景。
- **CodeGraph（`.codegraph/`）**：提供精确符号调用链、影响半径与受影响测试文件（`codegraph impact` / `codegraph affected`）。
- **OpenCodeReview（`.opencodereview/rule.json`）**：在提交或合入前按确定性范围与项目规则做行级缺陷与安全审查。

## 相关阅读

[构建、测试与部署](构建、测试与部署.md) · [CodeGraph 代码图谱](../架构与模块/CodeGraph%20代码图谱.md) · [鉴权与安全边界](../接口与配置/鉴权与安全边界.md)

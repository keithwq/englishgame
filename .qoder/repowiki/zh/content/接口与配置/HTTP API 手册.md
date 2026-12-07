# HTTP API 手册

[返回 Wiki 首页](../主页.md)

> 基线更新（2026-12-07）：新增 `GET /api/trial/words` 全词库每日试炼接口，并在 `POST /api/adventure/complete` 支持 `nodeKey = "daily_trial"` 权威结算分支。

## 通用约定

- 路由位于 `src/app/api/**/route.ts`，当前共 25 个 Route Handler 文件。
- 除注册、登录、游客和 `/api/auth/me` 的“未登录返回 user:null”外，业务接口通常要求登录；未登录返回 HTTP 401 和 `{ ok:false, error }`。
- 成功响应为 `{ ok:true, data }`，失败为 `{ ok:false, error }`；部分 TTS/ASR 直接返回音频或使用非统一错误 JSON。
- 写接口主要接受 JSON；ASR 使用 `multipart/form-data`；TTS 使用 GET query。
- `readJson` 无法解析时返回“请求体无效”；Zod 负责字段、枚举和范围校验。
- 前端若配置 `NEXT_PUBLIC_BASE_PATH`，需同时考虑路由前缀和 fetch 补丁。

下表“鉴权”仅概括当前代码：登录表示 `getCurrentUser()`，公开表示不要求会话。所有权限规则仍以具体路由为准。

## 冒险与学习记录

### `POST /api/adventure/complete`

登录。提交关卡结果和单词作答，写入复习、星级、奖励、BOSS 卡、语灵等。

请求关键字段：`nodeKey`、`courseCode`、`score(0–100)`、`stars(0–3)`、`cleared`、可选 `hearts`、`maxHearts`、`mistakes`、`wordResults(≤50)`。常规战役关经 `computeAuthoritativeBattleSettlement` 校验；当 `nodeKey === "daily_trial"` 时改由 `computeTrialSettlement` 权威校验并仅写回 FSRS 与试炼金币/XP，不写入 `UserNodeProgress` 或 `UserBossCard`（返回 `isDailyTrial: true`）。

主要返回：`cleared`、`stars`、`score`、`coinsEarned`、`xpEarned`、`petXpEarned`、`totalCoins`、`totalXp`、`leveledUp`、`newLevel`、`newStreak`、`newBadges`、`weakWords`、`pet`、`newlyCapturedSpirit`、`unlockedSpecies`、`isDailyTrial`。

### `GET /api/trial/words`

登录。查询参数：`courseCode`（须已解锁或 VIP，否则回落当前激活课程）、`limit`（4–10，默认 6）、`seed`。从当前课程 `Word` 全量数据（无 250–300 上限）+ FSRS 进度抽选 `beats` 返回，含 `courseTotalWords`、`reviewedCount`、`dueCount`。

详见[游戏运行链路](../架构与模块/游戏运行链路.md)。

### `POST /api/adventure/pickup`

登录。世界探索拾取的小额金币/星光与可选单词记录。`amount ≤ 10`、`starlight ≤ 20`，均可省略/为 0；`word` 最长 40。

### `GET /api/words`

登录。查询参数：

- `filter=all|wrong|favorite`；
- `courseId=<id>`。

all 最多 300 词；wrong/favorite 最多 200 条，并附进度。

### `POST /api/words/[id]/favorite`

登录。切换指定 **Word ID** 的收藏状态；若没有 UserWordProgress，会创建新卡。

### `POST /api/words/import`

登录。保存自定义词书：`name`、`content`、可选 `format`。支持 JSON 对象数组和简单分隔文本。

### `GET /api/data/export`

登录。导出当前用户的部分学习进度、最近 500 个会话、徽章、宠物和自定义词书，版本 1。

### `POST /api/data/import`

登录。合并 `{ data: { progress, customBooks, badges } }`；只恢复数据库中同 wordId 的部分进度，不能完整恢复 FSRS 调度。

## 课程与引导

### `POST /api/courses/unlock`

登录。body：`{ courseId }`。已解锁则切换当前课程；否则 VIP 免费、普通用户扣 120 金币并创建解锁记录。

### `POST /api/courses/switch`

登录。body：`{ courseId }`。VIP 可直接切换；普通用户必须已有解锁记录。

### `POST /api/onboarding`

登录。接收：

- 必填 `courseCode`；
- 可选 `species=fox|dragon|cat`；
- `petName`、`playerName`（1–16）；
- `ageMode=auto|fairytale|campus|youth|global`；
- 可选 `equippedHead`、`equippedAura`。

写入课程、年龄偏好、玩家/宠物信息、初始解锁，并将 onboardingVersion 设为 2。

### `POST /api/profile/preferences`

登录。body：`{ ageMode: "auto" | ... }`，更新剧情/难度偏好。

## 宠物与装扮

### `POST /api/pet/feed`

登录，无 body。5 分钟冷却；成功时心情 +20、宠物经验 +10。冷却中返回 `ok:false` 和等待说明。

### `POST /api/pet/rename`

登录。body：`{ petName }`；必须通过英文名校验与规范化。

### `POST /api/pet/select`

登录。body：`{ species }`。校验 VIP/捕获限制和初始物种金币价格，然后切换当前物种。

### `POST /api/cosmetics/buy`

登录。body：`{ cosmeticKey, equipNow? }`。只允许 price > 0 的非新手直购物品；扣金币、创建拥有记录并可立即装备。

### `POST /api/cosmetics/equip`

登录。body：`{ slot: "head"|"neck"|"hand"|"aura", cosmeticKey: string|null }`。校验拥有权、物品存在和槽位匹配。

### `POST /api/cosmetics/blindbox`

登录。body：`{ poolKey: "adventure"|"starlight" }`。扣 60/100 金币，按卡池和保底抽取；重复返还 25/45 金币。

## 鉴权

### `POST /api/auth/register`

公开。body：`email`、`name(1–20)`、`password(6–64)`。邮箱重复返回 409；创建用户、宠物和会话 Cookie。

### `POST /api/auth/login`

公开。body：`email`、`password`。失败统一返回“邮箱或密码错误”和 401；成功创建会话并确保宠物存在。

### `POST /api/auth/guest`

公开，无 body。创建随机邮箱游客、默认 KET 课程解锁、宠物、新手装扮和会话。

### `POST /api/auth/logout`

清除 `yc_session` Cookie，返回 `{ ok:true, data:{} }`。

### `GET /api/auth/me`

返回 `{ ok:true, data:{ user } }`；未登录时 `user=null`，不是 401。

## 语音

### `GET /api/tts`

公开（当前未调用登录校验）。query：

- `text`：必填，1–240 字符；
- `speaker`：fox/bee/nag/narrator 及 `*_en`、en，未知回退 `en`。

成功返回 `audio/mpeg`，带一年 immutable 缓存；服务器将 MP3 缓存在 `.cache/tts`，通过 Python `edge_tts` 合成。失败返回 500 JSON。

### `POST /api/asr`

登录。`multipart/form-data`：

- `audio`：文件，≤4 MiB；支持/推断 wav、webm、ogg、m4a、mp3；
- `targetWord`：必填，最长 40。

返回识别文本、是否匹配、最佳听辨、分数和 `tooQuiet`。底层为 Python faster-whisper，不是讯飞接口。

## 路由速查表

| 方法 | 路径 | 主要写操作/用途 |
|---|---|---|
| POST | `/api/adventure/complete` | 结算、FSRS、星级、奖励、图鉴 |
| POST | `/api/adventure/pickup` | 探索拾取与单词记录 |
| GET | `/api/words` | 单词本/错词/收藏 |
| POST | `/api/words/import` | 创建自定义词书 |
| POST | `/api/words/[id]/favorite` | 切换收藏 |
| GET | `/api/data/export` | 部分玩家数据导出 |
| POST | `/api/data/import` | 部分数据合并导入 |
| POST | `/api/courses/unlock` | 解锁并切换课程 |
| POST | `/api/courses/switch` | 切换已解锁/VIP 课程 |
| POST | `/api/onboarding` | 初始化引导 |
| POST | `/api/profile/preferences` | 保存 ageMode |
| POST | `/api/pet/feed` | 宠物互动 |
| POST | `/api/pet/rename` | 宠物改名 |
| POST | `/api/pet/select` | 切换语灵 |
| POST | `/api/cosmetics/buy` | 购买装扮 |
| POST | `/api/cosmetics/equip` | 装备/卸下装扮 |
| POST | `/api/cosmetics/blindbox` | 抽取盲盒 |
| POST | `/api/auth/register` | 注册 |
| POST | `/api/auth/login` | 登录 |
| POST | `/api/auth/guest` | 游客 |
| POST | `/api/auth/logout` | 退出 |
| GET | `/api/auth/me` | 当前用户（可为 null） |
| GET | `/api/tts` | 动态语音合成 |
| POST | `/api/asr` | 录音识别与单词匹配 |

## 相关阅读

[鉴权与安全边界](鉴权与安全边界.md) · [语音与媒体](语音与媒体.md) · [数据同步与备份](../课程与数据/数据同步与备份.md)

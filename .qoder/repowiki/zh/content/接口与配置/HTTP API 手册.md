# HTTP API 手册

[返回 Wiki 首页](../主页.md)

> 基线更新（2026-12-08 · Stage 2 Batches E–G）：新增 `GET /api/health`、`POST /api/vip/redeem`、`POST /api/auth/password/change`、`DELETE /api/auth/account`；`GET /api/tts` 接入登录校验、限流、预生成静态音频优先命中与磁盘上限清理；`POST /api/auth/register` 支持游客原地升级绑定并强制校验同意法律协议；`/api/auth/{login,register,guest}` 与 `/api/asr` 接入滑动窗口限流；`/api/adventure/complete` 补充返回 `todayStudySeconds`。
> 基线更新（2026-12-08）：新增 `GET /api/chapter2/units` 与 `GET /api/chapter2/stage`（动态第二章专题微关卡），`GET /api/trial/words` 支持可选 `mode=mixed|paraphrase|dictation`，`POST /api/adventure/complete` 支持 `ch2_topic_*` 结算及 `durationSec`/`wrongCount`/`timeoutCount` 写入 `StudySession`（零 Schema 变更）。

## 通用约定

- 路由位于 `src/app/api/**/route.ts`，当前共 31 个 Route Handler 文件。
- 除注册、登录、游客和 `/api/auth/me` 的“未登录返回 user:null”外，业务接口通常要求登录；未登录返回 HTTP 401 和 `{ ok:false, error }`。
- 成功响应为 `{ ok:true, data }`，失败为 `{ ok:false, error }`；部分 TTS/ASR 直接返回音频或使用非统一错误 JSON。
- 写接口主要接受 JSON；ASR 使用 `multipart/form-data`；TTS 使用 GET query。
- `readJson` 无法解析时返回“请求体无效”；Zod 负责字段、枚举和范围校验。
- 前端若配置 `NEXT_PUBLIC_BASE_PATH`，需同时考虑路由前缀和 fetch 补丁。

下表“鉴权”仅概括当前代码：登录表示 `getCurrentUser()`，公开表示不要求会话。所有权限规则仍以具体路由为准。

## 冒险与学习记录

### `POST /api/adventure/complete`

登录。提交关卡结果和单词作答，写入复习、星级、奖励、BOSS 卡、语灵等。

请求关键字段：`nodeKey`、`courseCode`、`score(0–100)`、`stars(0–3)`、`cleared`、可选 `hearts`、`maxHearts`、`mistakes`、`durationSec(0–7200)`、`wrongCount(0–100)`、`timeoutCount(0–100)`、`wordResults(≤50)`。每次结算（含胜负与每日试炼）均将时长与失误归因写入既有 `StudySession`（`minigame` 编码 `mode|w:x|t:y`）。常规战役关经 `computeAuthoritativeBattleSettlement` 校验；当 `nodeKey === "daily_trial"` 时改由 `computeTrialSettlement` 权威校验并仅写回 FSRS 与试炼金币/XP，不写入 `UserNodeProgress` 或 `UserBossCard`（返回 `isDailyTrial: true`）；当 `isChapterTwoTopicNode(nodeKey)`（`ch2_topic_*`）时改由 `computeChapterTwoSettlement` 权威校验，写入 `UserNodeProgress`、`StudySession`（`modeTag: "chapter2_topic"`）与 FSRS 进度（返回 `isChapterTwoTopic: true`）。

主要返回：`cleared`、`stars`、`score`、`coinsEarned`、`xpEarned`、`petXpEarned`、`totalCoins`、`totalXp`、`leveledUp`、`newLevel`、`newStreak`、`newBadges`、`weakWords`、`pet`、`newlyCapturedSpirit`、`unlockedSpecies`、`isDailyTrial`、`isChapterTwoTopic`、`todayStudySeconds`。

### `GET /api/trial/words`

登录。查询参数：`courseCode`（须已解锁或 VIP，否则回落当前激活课程）、`limit`（4–10，默认 6）、`seed`、可选 `mode`（`mixed` | `paraphrase` | `dictation`）。从当前课程 `Word` 全量数据（无 250–300 上限）+ FSRS 进度抽选 `beats` 返回，含 `courseTotalWords`、`reviewedCount`、`dueCount`；`youth`/`global` 自动注入同义替换与听英音直拼题型。

### `GET /api/chapter2/units`

登录。查询参数：`courseCode`（须已解锁或 VIP，否则回落当前激活课程）。读取当前课程全量 `Word` 数据与 `UserNodeProgress`，返回 `{ courseCode, courseTitle, ageTier, totalCourseWords, chapter1Cleared, chapter1ClearedCount, chapter1TotalCount, units }`。

### `GET /api/chapter2/stage`

登录。查询参数：`topic`（专题 slug）、`courseCode`、可选 `seed`。校验当前分龄第一章已通关（未通关返回 HTTP 403），按专题切片结合 FSRS 优先级生成第二章微关卡 `beats` 与 `nodeKey`（`ch2_topic_<slug>`）。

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

## 鉴权与账号生命周期

### `POST /api/auth/register`

公开。受 `authRegisterLimiter`（5 次/5 分钟/IP）限流。body：`email`、`name(1–20)`、`password(6–64)`、`agreedTerms: true`（强制同意用户协议、隐私政策与儿童个人信息保护说明）。邮箱重复返回 409；若调用方当前为游客会话（`@guest.lexipet.local`），则在原 `User` 记录上原地升级绑定，完整保留既有进度、金币与语灵，返回 `upgradedFromGuest: true`。

### `POST /api/auth/login`

公开。受 `authLoginLimiter`（10 次/分钟/IP）限流。body：`email`、`password`。失败统一返回“邮箱或密码错误”和 401；成功创建会话并确保宠物存在。

### `POST /api/auth/guest`

公开，无 body。受 `authGuestLimiter`（10 次/5 分钟/IP）限流。创建随机邮箱游客、默认 KET 课程解锁、宠物、新手装扮和会话。

### `POST /api/auth/password/change`

登录（且非游客）。受 `authPasswordLimiter`（5 次/5 分钟/用户）限流。body：`{ currentPassword, newPassword }`；校验原密码后更新哈希并刷新会话 Cookie。

### `DELETE /api/auth/account`

登录。受 `authAccountDeleteLimiter`（3 次/10 分钟/用户）限流。正式账号校验 `password`，游客账号校验 `confirmText === "确认注销"`；单事务清理该用户全部关联数据及 `User` 记录并清除会话 Cookie。

### `POST /api/auth/logout`

清除 `yc_session` Cookie，返回 `{ ok:true, data:{} }`。

### `GET /api/auth/me`

返回 `{ ok:true, data:{ user } }`；未登录时 `user=null`，不是 401。

## 会员兑换与系统运维

### `POST /api/vip/redeem`

登录。受 `vipRedeemLimiter`（8 次/5 分钟/用户）限流。游客调用返回 403 与 `code: "GUEST_BIND_REQUIRED"` 引导先绑定正式账号。body：`{ code }`；事务内校验未禁用/未过期/同批次未重复领取并原子扣减 `usedCount`，顺延 `membershipExpiresAt` 并写入 `VipRedeemLog`。

### `GET /api/health`

公开（`Cache-Control: no-store`）。执行 `SELECT 1` 检测数据库连通性，健康返回 200 `{ status: "ok", db: "up", timestamp }`，异常返回 503（不泄露配置与路径）。

## 语音

### `GET /api/tts`

登录。受 `ttsLimiter`（60 次/分钟/用户）限流。query：

- `text`：必填，1–240 字符；
- `speaker`：fox/bee/nag/narrator 及 `*_en`、en，未知回退 `en`。

优先直出 `public/audio/voices/` 离线预生成静态文件，未命中再查 `.cache/tts` 并通过可插拔 `ttsProvider.ts`（`edge` / `local_open` / `volcengine` / `aliyun` / `azure`）合成，异步触发 `TTS_CACHE_MAX_MB` 容量清理。

### `POST /api/asr`

登录。受 `asrLimiter`（20 次/分钟/用户）限流。`multipart/form-data`：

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
| POST | `/api/auth/register` | 注册或游客原地绑定（强制勾选协议 + 限流） |
| POST | `/api/auth/login` | 登录（限流） |
| POST | `/api/auth/guest` | 游客（限流） |
| POST | `/api/auth/password/change` | 修改密码（限流） |
| DELETE | `/api/auth/account` | 合规注销账号与级联删库（限流） |
| POST | `/api/auth/logout` | 退出 |
| GET | `/api/auth/me` | 当前用户（可为 null） |
| POST | `/api/vip/redeem` | VIP 兑换码核销（限流 + 游客引导绑定） |
| GET | `/api/health` | 健康检查（DB 连通性） |
| GET | `/api/tts` | 登录鉴权 + 静态优先 + 动态语音合成（限流） |
| POST | `/api/asr` | 录音识别与单词匹配（限流） |

## 相关阅读

[鉴权与安全边界](鉴权与安全边界.md) · [语音与媒体](语音与媒体.md) · [数据同步与备份](../课程与数据/数据同步与备份.md)

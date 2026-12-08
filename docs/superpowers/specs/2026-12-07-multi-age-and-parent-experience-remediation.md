# 语宠闯关 · 全年龄段孩子与家长视角体验测评及整改 Spec

- **日期**：2026-12-07
- **状态**：待执行（SDD Spec）
- **代码与线上基线**：commit `6c59a9b`（已部署至 `https://aibrain.wiki/eg`；`npm.cmd test` 78/78 通过、`npm.cmd run build` 生产构建通过）
- **前置整改归档**：上一轮全流程体验整改 Spec 见 [2026-12-07-playtest-ux-and-loop-remediation.md](file:///d:/games/EnglishGame/docs/superpowers/specs/2026-12-07-playtest-ux-and-loop-remediation.md)（P0–P3 共 14 项及全仓资源防线已完成）
- **目标**：站在 4 个年龄段学习者及其家长的真实使用场景出发，解决分龄断层、低龄焦虑、高龄画风/操作违和、中文线索防跳过及家长效果不可见问题，将产品从“初中/KET 单段好口碑”打磨为“全年龄段均可长期留存与信任推荐”。

---

## 1. 分年龄段现状测评总览（基线 `6c59a9b`）

| 年龄段 / 分龄线 | 覆盖课程 | 孩子体验 | 家长满意 | 核心亮点 | 最核心摩擦 / 扣分点 |
|---|---|---:|---:|---|---|
| **3–8 岁 · `fairytale` 启蒙童话** | `toddler / primary / oxford` | 3.5 / 5 | 3.0 / 5 | 水彩画风亲切、不逼开口可听音选图、战败给安慰经验 | `toddler` 与 `primary` 未真正分层；定级 0 分也不推 `toddler`；第 4 拍起进入倒计时拼写易焦虑；开局序幕与英文命名对低龄过难；书面语线索小娃看不懂 |
| **9–15 岁 · `campus` 初中校园** | `transition / ket / middle / pet / nce` | **4.5 / 5** | **4.2 / 5** | 校园早八循环+查寝猫+监考官题材共鸣强、12,175 词库扎实、错词收服闭环通顺 | 庭院与战斗共用月夜城堡底图，切换感弱；3–4 关打完后日常大词库入口不够显眼；家长看不到学习时长与失误归因 |
| **15–18 岁 · `youth` 高中推理** | `high / fce` | 3.6 / 5 | 3.6 / 5 | 语境例句+形近干扰项+「逻辑反驳战」有效度高 | 角色/UI 美术偏低幼（白胡子 `boss-principal.svg` 演档案室证人）；第 2 拍起连拼长词（`discrepancy`）缺桌面键盘直打；中文线索容易绕过读英文 |
| **16 岁+ · `global` 环球实战** | `ielts` | 3.0 / 5 | 3.0 / 5 | 机场改签/学术研讨/谈判台贴近雅思语境 | 笑脸闹钟（`spirit_clock`）在古堡前演海关核验官，“顶配剧本 × 童话美术”割裂最重；缺同义替换/搭配/听写等雅思刚需题型 |

---

## 2. 整改需求明细（按优先级）

### P0：核心分龄失真与高频交互痛点（最高 ROI，优先落地）

#### M0-1. 补齐 3–6 岁 `toddler` 独立无压启蒙模式与定级闭环
- **现象**：
  - 3–6 岁家长选了「童话启蒙 · 3–6 岁」，实际题面与小学 `primary` 完全一致，第 4 拍照样进限时倒计时拆字母拼写（如 `s ? a ? e`），幼儿容易因进度条变红紧张；
  - 6 道定级题全错仍只推荐 `primary`（绘本奇遇），永远不会落到 `toddler`；
  - 序幕向低龄展示“法庭/雅思”，且开局强制填写纯英文语灵名对 3–6 岁孩子门槛过高；部分线索（如“高木蔽日”等偏文言表述）低龄听不懂。
- **根因定位**：
  - [campaign.ts](file:///d:/games/EnglishGame/src/game/campaign.ts#L205-L219)：`toLevelCode` 将 `"toddler"` 直接归并为 `"primary"`；
  - [placement.ts](file:///d:/games/EnglishGame/src/game/placement.ts#L107-L155)：`recommendCourseCode` 仅返回 `high / middle / ket / primary`，无 `toddler` 分支；
  - [BeeEncounterScene.ts](file:///d:/games/EnglishGame/src/game/phaser/BeeEncounterScene.ts)：未对 `toddler` 禁用蓄力扣心惩罚与倒计时拼写；
  - [OnboardingFlow.tsx](file:///d:/games/EnglishGame/src/components/onboarding/OnboardingFlow.tsx)：3 页序幕与起名步骤未区分低龄极简模式。
- **改造方案**：
  1. **定级推荐闭环**：`recommendCourseCode` 中当 `tier1` 两题未全对且总分 `<= 2` 时，推荐 `"toddler"`（`3-6岁 · 童话启蒙`），同时补充对应单测；
  2. **`toddler` 专属温和玩法**：战斗场景感知 `courseCode === "toddler"`（或新增 `noPressureMode` 开关）时：
     - 全部 5 拍走「听音/识图选词」，不进入倒计时拆字母拼写；
     - 蓄力环仅作温和提示动画，超时不扣心、不打断连击、不记入惩罚性弱点；
     - 重写 `BEE_MEADOW_BEATS` 低龄线索，去掉文言词汇，改为口语化生活表达；
  3. **低龄开局减负**：在 `OnboardingFlow` 第一步支持直接选“我是 3–6 岁启蒙宝宝”快跳通道（跳过法庭/雅思介绍，默认使用精选英文昵称如 `Lumi` 一键开局）。
- **验收标准**：
  - 定级测验低分可推荐 `toddler`，且 `toddler` 对局全程不触发超时扣心与拼写拆字母；
  - 新增 `placement.test.ts` 与 `campaign.test.ts` 单测覆盖 `toddler` 推荐与无压节拍逻辑。

#### M0-2. 战斗「隐藏中文线索 / 纯英挑战」防跳过开关
- **现象**：当前战斗卡在英文句下方直接给出高度近似直译的中文 `cue`（如“未经允许强行潜入”→ `intrusion`，“专题研讨会”→ `symposium`），小学/初高中孩子容易不读英文句子直接看中文选答案，家长担心学玩脱节。
- **根因定位**：
  - [PhaserGameClient.tsx](file:///d:/games/EnglishGame/src/components/phaser/PhaserGameClient.tsx) 战斗卡片始终渲染 `cue` 中文线索；
  - `src/lib/gameSettings.ts` 中 `GameSettings` 暂无 `hideChineseClue` 字段。
- **改造方案**：
  - 在 `GameSettings`（`src/lib/gameSettings.ts`）新增 `hideChineseClue?: boolean` 偏好（`localStorage` 持久化）；
  - 战斗右上角设置与大地图系统设置弹窗增加「隐藏中文线索（专注英文语境）」开关（`youth` / `global` 档界面旁给出推荐引导）；
  - 开启后答题卡仅显示英文句与词性提示（如 `名词 · 语境填空`），提供“👁 偷看本句线索”单题临时按钮兜底；同时保留结算「双语 / 纯英」阅读同步。
- **验收标准**：
  - 开启「隐藏中文线索」后，识词/拼写/反驳卡均不默认露出中文释义；点击单题临时查看仅展开当前题线索，切下一题自动恢复隐藏；
  - 补充 `gameSettings` 或辅助函数单元测试。

#### M0-3. 桌面端 / 外接键盘拼写直打支持
- **现象**：高中、雅思及桌面端用户在拼写战遇到 `discrepancy`、`inconspicuous`、`symposium` 等长词时只能鼠标逐个点按钮，在倒计时压力下操作繁琐、有“比手速”感。
- **根因定位**：[PhaserGameClient.tsx](file:///d:/games/EnglishGame/src/components/phaser/PhaserGameClient.tsx) 仅给下方字母池 `<button>` 绑定了 `onClick`，未监听键盘按键。
- **改造方案**：
  - 抽出纯函数（如置于 [spellHint.ts](file:///d:/games/EnglishGame/src/game/spellHint.ts)）：根据按下的 `key`（`a-z`）在当前 `beeState.spellTiles` 中找出第一个未禁用（非系统自动填入）且未在 `pickedTileIds` 中的对应字母 tile；
  - 在 `PhaserGameClient.tsx` 拼写战斗态且无文本输入弹窗激活时监听 `window` `keydown`：
    - `a-z`：选中匹配字母块；
    - `Backspace`：触发一次手动退格（不撤销系统提示字母）；
    - `Enter`：命中态直接推进下一题，或在拼写未自动提交时辅助确认。
- **验收标准**：
  - 桌面端无需鼠标点击即可全键盘完成 `discrepancy` 拼写与退格；
  - 无可用该字母块时忽略按键不报错、不误触发；弹窗输入框聚焦时不拦截打字；
  - 在 [spellHint.test.ts](file:///d:/games/EnglishGame/src/game/spellHint.test.ts) 补全键盘映射单测。

#### M0-4. 将「每日词灵试炼」提权至 `/play` 一级入口
- **现象**：Batch 4 已上线 `/api/trial/words` 与 `/play?enter=trial`（连通 12,175 词库与 FSRS 调度），但目前入口仅放在 `/profile`「旅人志」里，孩子每天打开游戏默认只进 `/play`，通关 3–4 关后极易以为“没内容了”。
- **根因定位**：[PhaserGameClient.tsx](file:///d:/games/EnglishGame/src/components/phaser/PhaserGameClient.tsx) 庭院 HUD、章节抽屉及大地图覆盖层（[WorldOverworldOverlay.tsx](file:///d:/games/EnglishGame/src/components/phaser/WorldOverworldOverlay.tsx)）未放置日常试炼入口。
- **改造方案**：
  - 在 `/play` 庭院底部坞或顶栏右侧（与「章节/路线」并列）、大地图顶部卡片及通关卡底部增加「✨ 今日词灵试炼」入口按钮；
  - 标题上清晰标明“从当前教材大词库智能抽词（含 FSRS 到期复习）”，显示当前课程名与今日完成次数，让主线 4 关通关后自然过渡到每日刷词循环。
- **验收标准**：
  - 新/老玩家无需跳出 `/play` 进入 `/profile`，即可在庭院、大地图或通关卡一键发起「每日词灵试炼」。

---

### P1：四大世界观美术脱敏与视觉沉浸度升级（解决“同一座城堡换牌子”）

#### M1-1. 为 4 套分龄世界观配置独立庭院与战斗背景底图
- **现象**：从 3 岁童话到雅思跨国峰会，庭院与战斗背景全程都是同一张月夜古堡图，4 套分龄剧本缺乏真实场景切换感。
- **根因定位**：
  - [WorldMapScene.ts](file:///d:/games/EnglishGame/src/game/phaser/WorldMapScene.ts#L114) 硬编码 `"bg_camp"` 为 `/game-art/bg-camp-night.png`；
  - [textures.ts](file:///d:/games/EnglishGame/src/game/phaser/textures.ts#L29) 硬编码 `"bg_battle"` 为 `/game-art/bg-battle-midnight.png`。
- **改造方案**：
  - 按 `ageTier` 拆分并接入 4 套主题背景资源（`fairytale` 保留月亮林间庭院、`campus` 午夜教学楼与走廊、`youth` 钟楼档案馆与星海法庭、`global` 国际航站楼与峰会主厅）；
  - 统一通过 `ageTierBackdropKey(ageTier)` 在 `textures.ts`、`WorldMapScene.ts`、`BeeEncounterScene.ts`、`NagBubbleScene.ts`、`RebuttalDuelScene.ts` 动态切换；
  - 所有新增美术资源纳入 [assets.test.ts](file:///d:/games/EnglishGame/src/game/assets.test.ts) 自动校验。
- **验收标准**：
  - 切换 `fairytale / campus / youth / global` 四档进入 `/play` 时，庭院与战斗画布底图各自独立，无“古堡前办海关手续”违和感。

#### M1-2. 高龄线角色立绘去低幼化（优先替换海关核验官与档案室证人）
- **现象**：雅思线海关核验官使用笑脸小闹钟 `spirit-clock.svg`，高中悬疑线档案室证人使用慈祥笑眯眯的校长 `boss-principal.svg`，角色形象与严肃剧情冲突严重。
- **根因定位**：
  - [campaign.ts](file:///d:/games/EnglishGame/src/game/campaign.ts) `ch1_gl_airport` 绑定 `enemyTexture: "spirit_clock"`、`ch1_yt_crime_scene` 绑定 `enemyTexture: "boss_principal"`；
  - [phaserData.ts](file:///d:/games/EnglishGame/src/game/phaserData.ts) `getChapter1Cutscene` 对应复用同一组头像；
  - [cosmetics.ts](file:///d:/games/EnglishGame/src/game/content/cosmetics.ts) `witness_spirit`、`airport_spirit` 复用旧图。
- **改造方案**：
  - 新增契合悬疑推理与国际商务气质的角色立绘文件（均需符合 SVG `width/height/viewBox` 规范或高清透明 PNG，如 `npc-witness.svg` 档案室证人、`npc-customs.svg` 海关核验官、`npc-seminar.svg` 学术评审）；
  - 同步更新 `campaign.ts`、`phaserData.ts`、`cosmetics.ts`、`textures.ts`、`petSprite.ts` 与相关单测，并确保 `assets.test.ts` 全量通过。
- **验收标准**：
  - 高中与环球线主要 NPC 立绘具备清晰的角色辨识度与年龄段气质，所有 21 种语灵、过场剧情与 Phaser 贴图 100% 校验通过。

#### M1-3. 高龄视觉主题微调（克制过幼装饰）
- **改造方案**：
  - 在 `youth` 与 `global` 档支持中性极简卡框样式微调（保留品牌暖色识别度的同时减少过于童趣的贴纸装饰，如在未选定幼童装扮时用更干练的徽章替代部分卡通点缀）。
- **验收标准**：
  - 高中/成人用户进入 `/play` 第一屏观感更像“剧情语言 RPG/特训营”，而非纯幼儿早教卡片。

---

### P2：家长可见度、信任感与防误触护栏

#### M2-1. 家长极简学习周报卡（区分“真实不会”与“超时手慢”）
- **现象**：家长打开 `/profile` 只能看到碎片化的词印和待收服列表，不知道孩子今天学了几分钟、本周掌握多少新词、错题里有多少是因为“读题超时被蛰”而不是“真不会”。
- **根因定位**：
  - `prisma/schema.prisma` 中已存在 [StudySession](file:///d:/games/EnglishGame/prisma/schema.prisma#L165-L184) 模型（含 `startedAt`、`endedAt`、`correct`、`total`、`heartsLost`、`minigame`），但 [adventure/complete/route.ts](file:///d:/games/EnglishGame/src/app/api/adventure/complete/route.ts) 目前只写 `UserNodeProgress` 和 `UserWordProgress`，**尚未写入 `StudySession`**；
  - `BeeEncounterScene.ts` 已在内部统计 `wrongCount` 与 `timeoutCount`，结算时尚未透传给 `/api/adventure/complete` 做归因记录。
- **改造方案**（零破坏性 Schema 变更）：
  - 在 `/api/adventure/complete` 请求体可选接收 `durationSec` / `wrongCount` / `timeoutCount`（兼容旧客户端默认 0），每次战斗/试炼结算时写入一条 `StudySession`（`startedAt = now - duration`, `endedAt = now`）；
  - 在 [profile/page.tsx](file:///d:/games/EnglishGame/src/app/(app)/profile/page.tsx) 与 [ProfileChronicleClient.tsx](file:///d:/games/EnglishGame/src/components/profile/ProfileChronicleClient.tsx) 顶部新增紧凑的「📊 本周学习简报」卡：
    - 今日学习时长（分钟） & 近 7 天累计时长；
    - 本周新学词数 / 复习巩固词数 / 成功消错词数；
    - 近 7 天失误构成（选错拼错 vs 超时受击，如在 `StudySession` 或汇总结构记录），并给出针对性家长建议（如“超时较多，可开启隐藏提示慢慢读句”）。
- **验收标准**：
  - 完成一次关卡或每日试炼后，刷新 `/profile` 立即可见今日时长与练习词数增长；
  - 不需要修改数据库结构或执行破坏性 `db push`，线上 PostgreSQL 平滑兼容。

#### M2-2. 家长设置防误触与试玩存档防丢提醒
- **现象**：
  - [ProfileSettingsCard.tsx](file:///d:/games/EnglishGame/src/components/profile/ProfileSettingsCard.tsx#L37-L47) 中点击「剧情风格」立即切换整套战役，没有提示“只会切换剧本风格、课程词库保留”；
  - 游客试玩虽然零摩擦，但通关几关后若清浏览器缓存会丢失存档，当前缺少足够醒目的温和绑定提示。
- **改造方案**：
  - 切换 `ageMode` 前弹出内联轻量确认提示（展示变更前后剧情名，说明原有词库进度与金币/语灵完全保留）；
  - 当游客已通关 `>= 1` 关或拥有金币 `>= 50` 时，在 `/profile` 顶部展示“🔒 游客试玩中 · 一键绑定账号防存档丢失”卡片，支持直达注册/绑定流程并继承当前游客全部进度。
- **验收标准**：
  - 切换剧情风格不会无提示瞬间替换战役；游客通关首关后能在 `/profile` 清晰看到存档绑定引导。

#### M2-3. 修复未登录访问受保护页的并发 RSC 空指针日志噪音
- **现象**：线上部署后检查 `journalctl -u englishgame`，未登录请求 `/eg/play` 或 `/eg/collection` 返回 `307` 重定向时，服务器日志会打印 `TypeError: Cannot read properties of null (reading 'onboardingVersion')` 或 `(reading 'id')`。
- **根因定位**：Next.js App Router 并行渲染 `(app)/layout.tsx`（含 `redirect("/login")`）与各子页，子页（[play/page.tsx](file:///d:/games/EnglishGame/src/app/(app)/play/page.tsx)、[collection/page.tsx](file:///d:/games/EnglishGame/src/app/(app)/collection/page.tsx)、[pet/page.tsx](file:///d:/games/EnglishGame/src/app/(app)/pet/page.tsx)、[profile/page.tsx](file:///d:/games/EnglishGame/src/app/(app)/profile/page.tsx)）中存在读取 `user.xxx` 前未提前 `if (!user) redirect("/login")` 的分支。
- **改造方案**：在 4 个 `(app)/**/page.tsx` 获取 `user` 后第一时间显式 `if (!user) redirect("/login")` 提前退出，彻底消除 `307` 时服务端异常堆栈日志。
- **验收标准**：未登录访问 `/play`、`/collection`、`/pet`、`/profile` 仅正常返回 `307`，服务端日志零 `TypeError`。

---

### P3：高阶备考深化与长线内容延展（中长期）

#### M3-1. 高中 / 雅思专属高阶题型扩展（同义替换 · 固定搭配 · 听音听写）
- **改造方案**：在 `dailyTrial.ts` 与高阶关卡引入“同义替换配对（Paraphrase）”与“听英音直拼（Dictation）”，让 16 岁+ 备考群体获得超越普通背词软件的真实提分训练。

#### M3-2. 按教材 `topic` 动态生成第二章微关卡框架
- **改造方案**：结合 `data/words/*.json` 中的话题与词频，为已通关主线第一章的玩家动态解锁 Chapter II 专题单元，避免 4 关后内容断档。

#### M3-3. iPad / 桌面端宽屏横版双栏战斗布局
- **改造方案**：在 `lg:` 及以上断点提供“左画布演出 + 右侧大题卡与键盘提示区”的自适应排布，释放长句与逻辑反驳文本的阅读空间。

---

## 3. SDD 建议实施批次（供新会话直接执行）

建议在新会话中在 `.superpowers/sdd/2026-12-07-multi-age-remediation/` 下建台账，按以下 4 批顺序推进：

1. **Batch A（核心交互与低龄痛点 · P0）**：`M0-1`（`toddler` 独立启蒙与定级）→ `M0-2`（隐藏中文线索开关）→ `M0-3`（键盘直打拼写）→ `M0-4`（`/play` 每日试炼一级入口）。
2. **Batch B（分龄美术沉浸感 · P1）**：`M1-1`（4 套主题底图）→ `M1-2`（海关/证人等高龄 NPC 立绘更新）→ `M1-3`（高龄视觉微调）。
3. **Batch C（家长报表与服务健壮性 · P2）**：`M2-1`（`StudySession` 落库与本周学习简报卡）→ `M2-2`（切换风格确认与游客绑定引导）→ `M2-3`（消除 RSC `307` 空指针日志）。
4. **Batch D（高阶备考与长线内容 · P3，确认后开启）**：`M3-1`（同义替换/听写）→ `M3-2`（`topic` 第二章微关卡）→ `M3-3`（宽屏双栏战斗）。

---

## 4. 工程约束与每批验收红线

- **先读 Wiki 再改码**：启动前必读 [.qoder/repowiki/zh/content/主页.md](file:///d:/games/EnglishGame/.qoder/repowiki/zh/content/主页.md)，查调用链优先用 `codegraph explore / impact / callers`。
- **词库红线**：严禁对任何课程词库（12,175 词）套用固定 250–300 词上限。
- **全仓资产门禁**：每批必须跑通 `npm.cmd test`（含 [assets.test.ts](file:///d:/games/EnglishGame/src/game/assets.test.ts)）、`npm.cmd run lint`、`npx.cmd tsc --noEmit`、`npm.cmd run build`。
- **浏览器 E2E 强制检查项**：Playwright 回归必须完整走过标题页与过场剧情（不可全靠参数跳过），且对所有访问路由断言：`document.images` 全部 `complete && naturalWidth > 0`、`[data-img-fallback="true"]` 为 `0`、非预期 HTTP `>= 400` 为 `0`。
- **收尾同步**：运行 `ocr delegate preview` / `ocr delegate rule`、更新 `npm.cmd run graph:sync` / `graph:map` 及受影响 Repo Wiki 分册，部署 `/eg` 前确认 `.next/standalone` 同步 `.next/static` 与 `public/`，且不执行破坏性数据库 `push` 或 `seed`。

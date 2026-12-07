# 语宠闯关 · 全流程实机体验问题与整改 Spec

- **日期**：2026-12-07
- **状态**：待执行（SDD Spec）
- **体验基线**：本地全链路实机体验（`Landing -> Guest Onboarding -> /play 首关战斗与结算 -> /collection -> /pet -> /profile`）+ 源码核对
- **目标**：系统性修复实机体验暴露出的阻断性 Bug、战斗交互摩擦、次级页面一致性缺陷，并补齐错词复习与课程进度隔离闭环。

---

## 1. 背景与体验范围

本次基于新用户游客路径（定级 6/6 进入 `high` / `youth` 高中推理线，收编并派遣 `witness_spirit` 档案见证灵，完成首关并遍历 `/collection`、`/pet`、`/profile`）进行了端到端实机验证。

整体亮点（整改中必须保留）：
- 游客零摩擦开局与 6 题平滑定级体验；
- 庭院词印自带「不方便开口？换成听音选图」降级方案；
- 战败结算保留安慰经验与可点击发音的错词卡片，挫败感控制良好。

---

## 2. 整改需求明细（按优先级）

### P0：阻断级实机 Bug（必须优先清零）

#### P0-1. 拼写战「💡 提示」自动填字后，对应字母块未禁用导致误扣心
- **现象**：拼写题（如 `motive`）点击 `💡` 提示自动填入空位字母 `o` 后，下方字母池里的 `o` 按钮仍可点击；玩家顺手点中会被当作下一空位的错误输入，触发扣心（`-2` 心）并打断连击。
- **根因定位**：[PhaserGameClient.tsx](file:///d:/games/EnglishGame/src/components/phaser/PhaserGameClient.tsx#L2153-L2175) 仅依据 `pickedTileIds.includes(tile.id)` 判断按钮禁用态，未把被 `autoFilledIndices` 消耗的字符对应 `spellTile` 标记为已使用。
- **改造方案**：
  - 在 `BeeEncounterScene`（或 `PhaserGameClient` 的拼写状态同步）中，记录 `autoFilledIndices` 所消耗的 `tile.id`（按字母精准匹配一个未消耗的同字符 tile），或在渲染字母池时计算每个字符被 `autoFilledIndices` 占用的次数并禁用对应数量的 tile。
  - 确保已自动填入的字母块呈现「已填入/置灰禁用」视觉状态，不可再次点击，且 `⌫` 退格仅撤销玩家手动点选的 `pickedTileIds`，不撤销系统提示填入的字母。
- **验收标准**：
  - 拼写题点 `💡` 自动填入某字母后，字母池中对应的 1 个该字母按钮立即禁用；
  - 继续点击剩余字母完成拼写不会触发误判；
  - 补充单元测试覆盖「重复字母词（如 `alibi` / `discrepancy`）使用提示后的剩余可选字母池」逻辑。

#### P0-2. 8 种新收编语灵在 `/pet` 与 `PetAvatar` 中缺失立绘映射，回退为默认狐狸
- **现象**：在 `/collection` 或结算页派遣「档案见证灵（`witness_spirit`）」后，Phaser 庭院能正确渲染其形象，但进入 `/pet` 衣橱页仍显示默认橙色小狐狸（`pet-fox.png`）。
- **根因定位**：[PetAvatar.tsx](file:///d:/games/EnglishGame/src/components/game/PetAvatar.tsx#L4-L18) 的 `SPECIES_ART` 仅包含 13 个物种，缺少 `hallway_cat_spirit`、`proctor_spirit`、`witness_spirit`、`advocate_spirit`、`airport_spirit`、`seminar_spirit`、`diplomat_spirit`、`summit_spirit`，触发 `SPECIES_ART[species] ?? SPECIES_ART.fox` 回退。
- **改造方案**：
  - 以 `PET_CATALOG`（`src/game/content/cosmetics.ts`）为单一数据源统一读取 `artImage`（或在 `PetAvatar.tsx` 补全全部 21 种语灵资源映射，并新增单测断言 `PET_CATALOG` 中每个物种均有有效立绘/渲染方案，不再隐式回退到 `fox`）。
  - 检查头饰（如 `head_straw_hat`）在新语灵上的挂点偏移，避免帽子浮空过高。
- **验收标准**：
  - 任意已解锁/收编的语灵派遣后，在 `/play`、`/collection`、`/pet` 三处显示的形象一致；
  - 新增测试验证 `PET_CATALOG` 所有 `key` 均被 `PetAvatar` 支持。

#### P0-3. `/api/tts` 战斗中偶发 HTTP 500，缺少重试与前端静默降级
- **现象**：第一关战斗中请求 `/api/tts?speaker=nag&text=...` 出现 `HTTP 500` 报错。
- **根因定位**：[tts/route.ts](file:///d:/games/EnglishGame/src/app/api/tts/route.ts#L38-L53) 直接通过 `execFileAsync(python -m edge_tts ...)` 实时联网合成，单次网络波动或进程异常即直接返回 500。
- **改造方案**：
  - 服务端：对 `synthesizeEdgeTts` 增加 1 次短退避重试（如 300ms），并记录结构化错误日志（`speaker`、`text.length`、stderr 摘要）；检查主线高频台词是否已纳入静态 `VOICE_MANIFEST` 预置音频。
  - 客户端（`src/lib/tts.ts`）：当 `/api/tts` 返回非 2xx 或播放失败时，静默降级至浏览器 `window.speechSynthesis`（或跳过朗读不阻塞题目推进），避免音频失败卡死节奏。
- **验收标准**：
  - 模拟 `/api/tts` 返回 500 时，前端不产生未捕获异常，战斗可顺畅推进并自动降级朗读；
  - 服务端重试逻辑可被单测覆盖。

#### P0-4. 结算弹窗「双语 / 英文」切换仅改朗读模式，未同步控制中文显示
- **现象**：通关结算展开本关原文后，点击「英文」按钮高亮切换成功，但每条句子下方的中文翻译依然显示。
- **根因定位**：[PhaserGameClient.tsx](file:///d:/games/EnglishGame/src/components/phaser/PhaserGameClient.tsx#L2826-L2870) 中按钮仅更新 `ttsMode`，渲染层始终输出 `<span>{b.zh}</span>`。
- **改造方案**：
  - 当 `ttsMode === "en"` 时隐藏句子中文翻译（保留英文原句与目标词角标，或提供点击单句临时展开中文），使视觉与朗读模式一致；或在 UI 上明确区分「纯英阅读」与「双语对照」。
- **验收标准**：
  - 切换「英文」后，原文列表不再显示中文整句翻译；切回「双语」立即恢复显示。

---

### P1：核心战斗节奏与引导体验打磨

#### P1-1. 读题保护期进度条可视化 + 题间推进提示
- **现象**：读题保护期（`beeInGrace`）进度条固定为 `0%`（[PhaserGameClient.tsx](file:///d:/games/EnglishGame/src/components/phaser/PhaserGameClient.tsx#L1934)），玩家难以直观感知读题剩余时间；答对后等待动画与 TTS 自动推进偏慢。
- **改造方案**：
  - 读题阶段传入剩余比例 `beeGracePct`，渲染浅蓝色递减进度条，与后续橙/红蓄力条形成清晰阶段过渡。
  - 命中状态（`justInscribed`）在底部卡片给出明确的轻提示（如 `✦ 命中！点击卡片立即下一题 ▸`），并适当收紧自动推进等待时长。

#### P1-2. 结算弹窗底部主按钮吸底固定
- **现象**：[PhaserGameClient.tsx](file:///d:/games/EnglishGame/src/components/phaser/PhaserGameClient.tsx#L2635) 弹窗默认展开 5 句原文后，`回庭院` / `下一关 ▸` 被挤到滚动折叠区下方，首屏不可见。
- **改造方案**：将弹窗改为 `flex flex-col max-h-[84vh]`，中间内容区独立 `overflow-y-auto`，底部主操作按钮栏固定在底部（`shrink-0 border-t`），保证任何屏幕高度下主 CTA 始终可见。

#### P1-3. 多世界观战斗文案适配、长词拼写防折行、气泡防裁切
- **现象**：
  - 高中推理线（非蜜蜂关）敌人受击气泡仍显示 `"被蛰到了！"`；
  - 长度 >= 10 的单词（如 `discrepancy`）拼写槽最后一个字母会折行落单；
  - 敌方受击/对话气泡在窄屏右侧容易被裁切或与相邻气泡重叠。
- **改造方案**：
  - 按 `ageTier` 或关卡题材配置受击反馈短语（如童话线 `"被蛰到了！"`、推理线 `"证词动摇！"`、校园线 `"防线松动！"`、环球线 `"论点被击穿！"`）。
  - 拼写字母槽根据 `targetWord.length` 动态调整尺寸（`>= 10` 字母时使用更紧凑的 `h-8 w-7 text-sm` 与 `gap-1`），确保单行完整展示。
  - Phaser 场景内气泡坐标按画布宽度做左右安全边距 clamp，并避免同位置气泡重叠。

#### P1-4. 新手定级文案与庭院词印交互抛光
- **现象**：
  - 定级 6 题标题全部固定为「热身小问」，第 6 题把单词 `preserve` 称为「这句话」；
  - 课程选择「校内分龄」5 张卡在 2 列网格中最后 1 张落单；
  - 庭院 `✨ 词印` 点击热区偏小，且首关完成后回庭院会重复刷新同一个 `starlight` 词印。
- **改造方案**：
  - 修正第 6 题文案（「这个词」），按题号递增阶段副标题（如热身 → 进阶 → 挑战）；
  - 扩大庭院词印点击判定热区，并在前端会话/当日状态中记录已拾取词印，回庭院时轮换未拾取的新词。

---

### P2：次级页面、文案与桌面端适配

#### P2-1. VIP 语灵被动差异化 + 修正硬编码护盾文案
- **根因定位**：
  - [phaserData.ts](file:///d:/games/EnglishGame/src/game/phaserData.ts#L38-L77) 未给 VIP 语灵（`owl`、`unicorn`、`celestial`）配置独立 `case`，全部落入 `default`（`灵巧洞察 · 提示+1`）；
  - [pet/page.tsx](file:///d:/games/EnglishGame/src/app/(app)/pet/page.tsx#L35) 硬编码 `"炽焰小龙专属开局护盾"`，与实际物种名 `星鳞萌龙` 及多只护盾型收编语灵冲突。
- **改造方案**：
  - 为 `owl`、`unicorn`、`celestial` 补充差异化被动定义，并核对各被动属性在战斗场景中的真实消费情况；
  - 将 `/pet` 护盾技能描述改为通用准确文案（如 `"护盾型语灵专属（如星鳞萌龙、考场守护灵等）"`）。

#### P2-2. 桌面端底部导航栏宽度与内容列对齐 + 标题对比度核查
- **根因定位**：[AppShellChrome.tsx](file:///d:/games/EnglishGame/src/components/AppShellChrome.tsx#L30) 内容区限制为 `max-w-md` 居中，而 [BottomNav.tsx](file:///d:/games/EnglishGame/src/components/BottomNav.tsx#L22) 的外层 `<nav>` 横跨 `inset-x-0` 全屏宽度，桌面端割裂感明显；同时需核查 `/collection` 与 `/pet` 页面顶部 `<h1>` 在不同浏览器/样式下的实际对比度（实机体验中出现深色标题叠加深蓝背景的辨识度问题）。
- **改造方案**：
  - 桌面端（`sm:` 及以上）将 `BottomNav` 外框收敛至与 `max-w-md` 居中容器一致（或默认启用居中悬浮胶囊样式）；
  - 核查并固化 `/collection`、`/pet` 页面 `<h1>` 的高对比度浅色字色，确保不被全局样式或字体规则覆盖。

#### P2-3. 词表去重与血量无障碍标签
- **改造方案**：
  - `/profile` 展开的课程词表按 `word.toLowerCase()` 做展示去重（同时排查数据源中如 `August` / `ability` / `The` 的重复词条来源）；
  - 战斗血量心形容器补充 `aria-label={`剩余 ${hearts}/${maxHearts} 颗心`}`，单个心形加 `aria-hidden="true"`。

---

### P3：学习闭环与多课程进度演进（中长期）

#### P3-1. 修正多课程切换下的主线进度隔离
- **根因定位**：[play/page.tsx](file:///d:/games/EnglishGame/src/app/(app)/play/page.tsx#L35-L41) 查询 `userNodeProgress` 未按当前 `courseCode` 过滤，而 `/api/adventure/complete` 是按 `(userId, nodeKey, courseCode)` 唯一键落库，导致切课后解锁展示与存库口径不一致。
- **改造方案**：明确产品决策（推荐：按当前 `courseCode` 过滤 `UserNodeProgress`，或在切课时展示跨课程总进度徽标但本课程节点独立追踪），并同步更新 `/collection` 与 Wiki 文档。

#### P3-2. `/profile` 弱词一键开启「错词特训战」
- **改造方案**：在 `/profile` 的「待收服词灵 / 薄弱词」区块增加「⚔️ 立即特训这 N 个弱词」CTA，跳转 `/play?enter=revenge`（或专用弱词复仇模式），直接把 FSRS 弱词队列送入战斗，打通「学 → 错 → 战 → 消错」闭环。

#### P3-3. 打通课程词库（12,175 词）与「每日词灵试炼」玩法
- **改造方案**：在保留现有 15 关手工剧情主线的基础上，新增「每日词灵试炼 / 无尽刷词」模式：动态从当前 `Course.words` + FSRS 到期词抽题，复用识词/拼写/弹幕战斗引擎，解决切课无感与 3–4 关通关后缺乏留存的问题。

---

## 3. SDD 建议拆解批次（供新会话规划）

建议按以下 4 个独立批次推进（每批完成后跑通测试并做最小回归）：

1. **Batch 1（P0 阻断 Bug 清零）**：P0-1 提示字母禁用 + P0-2 `PetAvatar` 全物种立绘对齐 + P0-3 TTS 重试与前端降级 + P0-4 结算双语/英文显隐同步。
2. **Batch 2（P1 战斗与引导打磨）**：P1-1 读题进度条与快进提示 + P1-2 结算按钮吸底 + P1-3 分世界观受击文案/长词防折行/气泡防裁切 + P1-4 定级文案与庭院词印优化。
3. **Batch 3（P2 次级页面与一致性）**：P2-1 VIP 被动与护盾文案修正 + P2-2 桌面端底栏对齐与标题对比度固化 + P2-3 词表去重与无障碍补齐。
4. **Batch 4（P3 闭环增强，可按需开启）**：P3-1 多课程进度隔离 + P3-2 `/profile` 弱词特训入口 + P3-3 课程词库动态试炼（单独出设计后再实施）。

---

## 4. 工程约束与回归清单

- **基线测试**：每批次结束必须运行 `npm.cmd test` 与 `npm.cmd run lint`，关键逻辑（提示禁用、全物种立绘覆盖、TTS 降级、多课程进度）必须补充自动化测试。
- **词库红线**：严禁对课程词库套用固定 250–300 词上限（遵循 `AGENTS.md`）。
- **代码图谱与 Wiki 同步**：结构性改动后运行 `npm.cmd run graph:sync` 与 `npm.cmd run graph:map`；若行为/数据口径变化，同步更新 `.qoder/repowiki/zh/content/` 对应分册与 `meta/repowiki-metadata.json`。
- **提交前审查**：运行 `ocr delegate preview` 与 `ocr delegate rule <files...>` 完成项目规则自查。

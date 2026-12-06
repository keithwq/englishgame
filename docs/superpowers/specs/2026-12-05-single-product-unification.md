# 语宠闯关 · 星语编年史：单战役主线统一架构决策（方案 A）

- 日期：2026-12-05
- 状态：已落地实现
- 对应审计：
  - [2026-12-05-audit-conclusions.md](file:///d:/games/EnglishGame/docs/superpowers/audits/2026-12-05-audit-conclusions.md)
  - [2026-12-05-two-campaigns-one-save.md](file:///d:/games/EnglishGame/docs/superpowers/audits/2026-12-05-two-campaigns-one-save.md)
  - [2026-12-05-first-session-experience-audit.md](file:///d:/games/EnglishGame/docs/superpowers/audits/2026-12-05-first-session-experience-audit.md)

---

## 1. 选定的唯一主线战役（方案 A）

彻底终结「同一个存档两套互相不认进度的战役」问题，仓库收敛为**唯一主线：《语宠闯关 · 星语编年史》**（[campaign.ts](file:///d:/games/EnglishGame/src/game/campaign.ts)）：

1. **一条连续剧情主线，而非两套世界**：
   - 主线全部在 `/camp` 的 Phaser 庭院与实机遭遇场景（`WorldMapScene` / `BeeEncounterScene` / `NagBubbleScene`）中推进，画布内自带「📜 星语章节卷轴」抽屉、单层 HUD 与 4 项底部导航（`庭院 /camp`、`图鉴 /codex`、`语灵 /pet`、`我的 /profile`）。
   - 通关进度、星级、FSRS 记忆回流与有声图鉴全部记在同一张战役表 `CAMPAIGN_STAGES` 上，顺序解锁、前后端与图鉴完全一致。
2. **分龄差异化：不仅词句难度不同，关卡构成与战斗节奏也不同**：
   - **三档战斗难度梯度**（`AGE_TIER_META`）：
     - **启蒙童话（`fairytale`）**：温和蓄力流速（`0.78x`）、前 3 拍识词破招 + 后 2 拍拼词共鸣、慢速弹幕（`0.82x`）。
     - **少年吐槽（`campus`）**：标准蓄力流速（`1.0x`）、前 2 拍识词 + 后 3 拍拼词、标准弹幕（`1.0x`）。
     - **青春进阶（`youth`）**：快速蓄力（`1.18x`）、仅第 1 拍识词 + 后 4 拍拼词共鸣、高速弹幕（`1.18x`）。
   - **共同主线 + 分龄专属关卡**：
     - **启蒙童话（3 幕）**：`ch1_bee_meadow`（共同主线） → **`ch1_ft_firefly`（萤火糖果桥 · 启蒙专属）** → `ch1_nag_bridge`（主线 BOSS）。
     - **少年吐槽（4 幕）**：`ch1_bee_meadow` → **`ch1_cp_clocktower`（午夜作业钟楼 · 少年专属）** → `ch1_nag_bridge` → **`ch2_cp_riddle`（钟楼谜语回廊 · 高阶专属）**。
     - **青春进阶（4 幕）**：`ch1_bee_meadow` → **`ch1_yt_cipher`（钟楼暗码推演 · 青春专属）** → `ch1_nag_bridge` → **`ch2_yt_tribunal`（星海礼堂裁决战 · 高龄终战 BOSS）**。
   - 每个关卡的英语例句、目标词与音标均根据当前教材（`primary` / `ket` / `middle` / `high`）动态注入。
3. **FSRS 闭环与有声图鉴沉淀**：
   - 每次遭遇战无论胜负均通过 [complete/route.ts](file:///d:/games/EnglishGame/src/app/api/adventure/complete/route.ts) 与 [memory-sync.ts](file:///d:/games/EnglishGame/src/lib/memory-sync.ts) 写入 FSRS；答错词优先回流到下一次弹幕战及「🔥 薄弱词复仇试炼」（`/camp?enter=revenge`）。
   - 故事关通关立即收录至 `/codex` 双语有声作品馆，BOSS 击败收录至 BOSS 名片馆；图鉴里的「去庭院解锁 / 再去刷金币」全部直接回流 `/camp?stage=<key>`。

---

## 2. 明确彻底拆除的旧战役与冗余壳层

- **删除第二套战役页面与组件**：`src/app/(app)/world/`、`src/app/(app)/play/`、`src/components/map/`、`src/components/play/`、`src/game/content/adventure.ts`、`src/game/content/adventure.test.ts`。
- **统一重定向**：`/trials`、`/courses`、`/worlds/[courseId]`、`/dashboard` 全部重定向至 `/camp`。
- **移除双 HUD 壳层**：`BottomNav` 恢复 4 项（庭院 / 图鉴 / 语灵 / 我的），`AppShellChrome` 仅保留统一星夜奇幻风格。

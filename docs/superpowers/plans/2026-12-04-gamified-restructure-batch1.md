# 语宠闯关 v7 · 第一批实施计划（共享外壳 + 组装/排序引擎 + 营地/世界地图）

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把工具化项目改造成游戏骨架的第一批：共享战斗外壳、组装引擎（4 种玩法）、排序引擎（4 种玩法）、KET 世界地图与第一章可通关的完整闭环。

**Architecture:** 新建纯 TS 游戏域 `src/game/`（不依赖 React/Prisma，可单测）：`core/` 管生命/敌人/连击/蓄力/技能，`engines/` 管两类互动玩法，`content/` 存 32 种玩法配置、敌人与 KET 世界编排。服务端 `src/lib/game-service.ts` 组装遭遇与权威结算；前端 `components/battle/` 的共享外壳按 `stage.minigame` 挂载 `AssembleBoard` 或 `SequenceBoard`。

**Tech Stack:** Next.js 16.4.6（App Router）、React 19.3、Prisma 6.19.3 + SQLite、Tailwind 4、tsx + Node 内置 test。不新增依赖。

**Spec:** `docs/superpowers/specs/2026-12-04-gamified-restructure-design.md`（v7）

## Global Constraints

- 版本锁定：Next 16.4.6 / React 19.3 / Prisma 6.19.3 / TS 5，不升级、不新增依赖。
- 遵守仓库 `AGENTS.md`：写 Next 代码前先读 `node_modules/next/dist/docs/` 对应指南；路由参数是 `Promise`（参照现有 `src/app/(app)/courses/[id]/page.tsx`）。
- `src/game/**` 为纯领域层：只允许相对 import，禁止 import React / Next / Prisma / `@/lib`。
- 测试：`tsx --test` + `node:assert`，测试文件与实现同目录（`*.test.ts`）。
- 相对 import 一律不带 `.ts` 扩展名（`tsconfig` 为 `moduleResolution: bundler`，Next 与 tsc 均不接受扩展名导入）。
- 结算服务端权威：客户端只上报 `bonusGold`（上限 `correct*5+20`），不再上报血量。
- 文案面向小学高年级：中文、第二人称、怪诞幽默、不恐怖。
- 移动端优先：沿用现有 `max-w-md` 与 Tailwind 视觉体系（`bg-white`、`rounded-3xl`、`ring-1 ring-black/5`、`text-ink`、`brand-500`）。
- 任务步骤中的 `git commit`：仅在用户明确授权提交后执行；未授权则跳过，并在阶段汇报中列出待提交文件。
- 本计划只覆盖第一批；32 种玩法的其余 24 种、激励系统、PET 词库在后续批次计划中实施（本批已预置 32 条配置数据与 `batch` 标记，未实装的玩法在地图上显示“建设中”）。

## 文件结构（本批）

```
src/game/
  types.ts                     # 领域类型 + 32 玩法的 key/engine/unit
  core/rewards.ts              # 星级/金币/敌人血量/词长时间公式
  core/rewards.test.ts
  core/battle.ts               # 共享外壳：生命/护盾/连击/合击/蓄力/技能
  core/battle.test.ts
  engines/assemble.ts          # 组装引擎：spell/fill/anagram/dictation
  engines/assemble.test.ts
  engines/sequence.ts          # 排序引擎：jigsaw/chain/river/sentenceRain
  engines/sequence.test.ts
  scheduler.ts                 # FSRS 出词排序（到期→错词→新词）
  scheduler.test.ts
  content/minigames.ts         # 32 种玩法配置（名称/引擎/单位/提示/批次）
  content/minigames.test.ts
  content/enemies.ts           # 5 种敌人定义
  content/worlds.ts            # KET 8 章 × 30 关编排 + 模板世界
  content/worlds.test.ts

src/lib/
  battle.ts                    # 修改：petBattleKit 改为主动技能充能版
  game-service.ts              # 新增:组装遭遇 buildEncounter / 权威结算 settleBattle

src/app/
  api/game/encounter/route.ts  # 新增
  api/game/complete/route.ts   # 新增
  api/review/word/route.ts     # 修改：接受 shielded，维护 heartsLost
  (app)/camp/page.tsx          # 新增：营地（首页）
  (app)/worlds/[courseId]/page.tsx  # 新增：世界地图
  (app)/battle/[stageId]/page.tsx   # 新增：战斗页
  (app)/trials/page.tsx        # 新增：试炼入口（复用旧 learn 页）
  (app)/dashboard/page.tsx     # 改为重定向 /camp
  (app)/courses/page.tsx       # 改为重定向 /camp
  (app)/courses/[id]/page.tsx  # 改为重定向 /worlds/[id]
  (app)/learn/word/page.tsx    # 改为按 stageId 重定向 /battle/[stageId]
  (app)/learn/boss/page.tsx    # 同上
  page.tsx                     # 已登录重定向 /camp

src/components/
  BottomNav.tsx                # 修改：冒险/语灵/试炼/档案
  battle/BattleScreen.tsx      # 外壳：遭遇→提示卡→战斗→结算
  battle/BattleHud.tsx         # 生命/敌方血条/连击/蓄力条/技能
  battle/TrialIntroCard.tsx    # 一句话提示卡
  battle/BattleResult.tsx      # 星级/奖励/解析/重试
  battle/AssembleBoard.tsx     # 组装引擎 UI（4 变体）
  battle/SequenceBoard.tsx     # 排序引擎 UI（4 变体）

prisma/schema.prisma           # 修改：Stage/StudySession 新字段
prisma/seed.ts                 # 重构：按 world 定义生成关卡
package.json                   # 新增 npm test 脚本
```

---

### Task 1: 测试脚手架 + 奖励公式

**Files:**
- Modify: `package.json`（scripts）
- Create: `src/game/core/rewards.ts`
- Create: `src/game/core/rewards.test.ts`

**Interfaces:**
- Produces: `enemyHpFor(units:number):number`、`starsFor(heartsLeft:number,heartsMax:number,cleared:boolean):number`、`spellTimeSec(length:number,scale?:number):number`、`spellGold(length:number):number`、`isCrit(remainingMs:number,totalMs:number):boolean`、`battleRewards(correct:number,stars:number,cleared:boolean,bonusGold?:number):{xp:number;coins:number;petExp:number}`

- [ ] **Step 1: 写失败测试**

```ts
// src/game/core/rewards.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { enemyHpFor, starsFor, spellTimeSec, spellGold, isCrit, battleRewards } from "./rewards";

test("敌人血量=单位数，至少 1", () => {
  assert.equal(enemyHpFor(10), 10);
  assert.equal(enemyHpFor(0), 1);
});

test("星级按剩余生命", () => {
  assert.equal(starsFor(3, 3, true), 3);
  assert.equal(starsFor(2, 3, true), 2);
  assert.equal(starsFor(1, 3, true), 1);
  assert.equal(starsFor(0, 3, true), 0);
  assert.equal(starsFor(3, 3, false), 0);
});

test("词长时间三档并支持敌人缩放", () => {
  assert.equal(spellTimeSec(4), 18);
  assert.equal(spellTimeSec(7), 24);
  assert.equal(spellTimeSec(10), 32);
  assert.equal(spellTimeSec(10, 0.8), 26); // 32*0.8=25.6 → round 26
});

test("词长金币三档", () => {
  assert.equal(spellGold(4), 1);
  assert.equal(spellGold(7), 2);
  assert.equal(spellGold(10), 3);
});

test("剩余时间过半为暴击", () => {
  assert.equal(isCrit(6000, 10000), true);
  assert.equal(isCrit(5000, 10000), false);
});

test("结算奖励：失败只给少量 XP，胜利按星级", () => {
  assert.deepEqual(battleRewards(4, 0, false, 3), { xp: 12, coins: 3, petExp: 5 });
  assert.deepEqual(battleRewards(8, 3, true, 6), { xp: 8 * 8 + 45, coins: 16 + 15 + 6, petExp: 45 });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx tsx --test src/game/core/rewards.test.ts`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 最小实现**

```ts
// src/game/core/rewards.ts
export function enemyHpFor(units: number): number {
  return Math.max(1, units);
}

export function starsFor(heartsLeft: number, heartsMax: number, cleared: boolean): number {
  if (!cleared || heartsLeft <= 0) return 0;
  if (heartsLeft >= heartsMax) return 3;
  if (heartsLeft >= heartsMax - 1) return 2;
  return 1;
}

export function spellTimeSec(length: number, scale = 1): number {
  const base = length >= 9 ? 32 : length >= 6 ? 24 : 18;
  return Math.round(base * scale);
}

export function spellGold(length: number): number {
  return length >= 9 ? 3 : length >= 6 ? 2 : 1;
}

export function isCrit(remainingMs: number, totalMs: number): boolean {
  return totalMs > 0 && remainingMs / totalMs > 0.5;
}

export function battleRewards(correct: number, stars: number, cleared: boolean, bonusGold = 0) {
  const bonus = Math.max(0, bonusGold);
  if (!cleared) return { xp: correct * 3, coins: bonus, petExp: 5 };
  return { xp: correct * 8 + stars * 15, coins: correct * 2 + stars * 5 + bonus, petExp: 15 + stars * 10 };
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx tsx --test src/game/core/rewards.test.ts`
Expected: PASS（6 tests）

- [ ] **Step 5: 加 npm 脚本并提交（提交需用户授权）**

```json
"test": "tsx --test src/game/core/rewards.test.ts src/game/core/battle.test.ts src/game/engines/assemble.test.ts src/game/engines/sequence.test.ts src/game/scheduler.test.ts src/game/content/minigames.test.ts src/game/content/worlds.test.ts"
```

```bash
git add package.json src/game/core/rewards.ts src/game/core/rewards.test.ts
git commit -m "feat(game): 奖励与星级公式 + 测试脚手架"
```

---

### Task 2: 领域类型 + 32 玩法目录 + 敌人图鉴

**Files:**
- Create: `src/game/types.ts`
- Create: `src/game/content/minigames.ts`
- Create: `src/game/content/minigames.test.ts`
- Create: `src/game/content/enemies.ts`

**Interfaces:**
- Produces: 类型 `MinigameKey`（32 个 key 字面量）、`EngineKey`、`MinigameDef`、`WordEntry`、`SentenceUnit`、`EnemyDef`、`PetKit`、`BossGimmick`、`EncounterConfig`；常量 `MINIGAME_DEFS: Record<MinigameKey, MinigameDef>`、`BATCH1_MINIGAMES: MinigameKey[]`、`ENEMIES: Record<string, EnemyDef>`、`DEFAULT_ENEMY: EnemyDef`。

- [ ] **Step 1: 写失败测试**

```ts
// src/game/content/minigames.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { MINIGAME_DEFS, BATCH1_MINIGAMES } from "./minigames";
import { ENEMIES } from "./enemies";

test("共 32 种玩法且 key 唯一", () => {
  const keys = Object.keys(MINIGAME_DEFS);
  assert.equal(keys.length, 32);
  assert.equal(new Set(keys).size, 32);
});

test("第一批 8 种且引擎正确", () => {
  assert.deepEqual(BATCH1_MINIGAMES.sort(), [
    "anagram", "chain", "dictation", "fill", "jigsaw", "river", "sentenceRain", "spell",
  ].sort());
  assert.equal(MINIGAME_DEFS.spell.engine, "assemble");
  assert.equal(MINIGAME_DEFS.jigsaw.engine, "sequence");
  assert.equal(MINIGAME_DEFS.jigsaw.unit, "sentence");
  assert.equal(MINIGAME_DEFS.spell.batch, 1);
  assert.equal(MINIGAME_DEFS.snake.batch, 3);
});

test("每种玩法都有名称、图标、一句话提示", () => {
  for (const def of Object.values(MINIGAME_DEFS)) {
    assert.ok(def.name.length > 0);
    assert.ok(def.icon.length > 0);
    assert.ok(def.hint.length >= 8);
  }
});

test("敌人图鉴含 5 种且规则齐全", () => {
  assert.equal(Object.keys(ENEMIES).length, 5);
  for (const e of Object.values(ENEMIES)) {
    assert.ok(e.baseTimeSec > 0);
    assert.ok(e.timeScale > 0);
    assert.ok(e.chargeIntervalMs >= 8000);
    assert.ok(["hide", "shuffle", "consume"].includes(e.hazard));
  }
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx tsx --test src/game/content/minigames.test.ts`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现类型与目录**

```ts
// src/game/types.ts
export type EngineKey =
  | "assemble" | "sequence" | "catch" | "match"
  | "steer" | "lane" | "timing" | "defense";

export type MinigameKey =
  | "spell" | "fill" | "anagram" | "dictation"
  | "jigsaw" | "chain" | "river" | "sentenceRain"
  | "whack" | "letterRain" | "bubbles" | "treasure" | "spot" | "flash"
  | "match" | "memory" | "crush" | "domino" | "feed"
  | "snake" | "maze" | "echoMaze"
  | "flight" | "earRun" | "parkour" | "minecart" | "gatekeeper"
  | "wheel" | "fishing" | "breakout"
  | "towerDefense" | "snowball";

export type UnitKind = "word" | "sentence";
export type BattleMode = "battle" | "boss";

export type MinigameDef = {
  key: MinigameKey;
  name: string;
  icon: string;
  engine: EngineKey;
  unit: UnitKind;
  hint: string;
  batch: 1 | 2 | 3 | 4;
};

export type WordEntry = {
  id: string;
  text: string;
  meaning: string;
  phonetic?: string | null;
  example?: string | null;
  exampleMeaning?: string | null;
};

export type SentenceUnit = {
  wordId: string;
  text: string;
  meaning: string;
  tokens: string[];
};

export type EnemyDef = {
  key: string;
  name: string;
  emoji: string;
  baseTimeSec: number;
  timeScale: number;
  decoys: number;
  chargeIntervalMs: number;
  hazard: "hide" | "shuffle" | "consume";
};

export type PetKit = {
  emoji: string;
  name: string;
  level: number;
  extraHearts: number;
  shield: number;
  hint: number;
  slow: number;
};

export type BossGimmick =
  | "erase" | "devour" | "shuffle" | "fold"
  | "thunder" | "armor" | "fade" | "zero";

export type EncounterConfig = {
  sessionId: string;
  stageId: string;
  stageTitle: string;
  chapterTitle: string;
  mode: BattleMode;
  minigame: MinigameKey;
  enemy: EnemyDef;
  pet: PetKit;
  maxHearts: number;
  enemyMaxHp: number;
  words: WordEntry[];
  sentences: SentenceUnit[];
  challengeWords: WordEntry[];
  bossGimmick: BossGimmick | null;
};
```

```ts
// src/game/content/minigames.ts
import type { MinigameDef, MinigameKey } from "../types";

const def = (
  key: MinigameKey, name: string, icon: string,
  engine: MinigameDef["engine"], unit: MinigameDef["unit"], batch: MinigameDef["batch"], hint: string,
): MinigameDef => ({ key, name, icon, engine, unit, hint, batch });

export const MINIGAME_DEFS: Record<MinigameKey, MinigameDef> = {
  spell: def("spell", "拼词施法", "⚔️", "assemble", "word", 1, "选一张咒语卡，用字母牌拼出单词施法。词越长，金币越多。"),
  fill: def("fill", "缺字补碑", "🧩", "assemble", "word", 1, "单词缺了字母，从下面挑字母补全它。"),
  anagram: def("anagram", "乱序重排", "🔀", "assemble", "word", 1, "字母被打乱了，按正确顺序点出来。"),
  dictation: def("dictation", "听写拼词", "🎧", "assemble", "word", 1, "只听发音，把单词拼出来。"),
  jigsaw: def("jigsaw", "碎语拼碑", "🪨", "sequence", "sentence", 1, "把单词拼图排成一句通顺的英文。"),
  chain: def("chain", "句子接龙", "🔗", "sequence", "sentence", 1, "看中文意思，每次选出句子里下一个正确的词。"),
  river: def("river", "句子过河", "🌊", "sequence", "sentence", 1, "踩着单词石块，按语序过河。"),
  sentenceRain: def("sentenceRain", "句子拼图雨", "🌧️", "sequence", "sentence", 1, "按语序接住落下的词块。"),
  whack: def("whack", "回声捕手", "🔨", "catch", "word", 2, "听发音，敲中写着这个词的地鼠。"),
  letterRain: def("letterRain", "字母雨", "🔤", "catch", "word", 2, "字母落下，按单词顺序点它们。"),
  bubbles: def("bubbles", "泡泡拼词", "🫧", "catch", "word", 2, "戳破泡泡，按顺序收集字母。"),
  treasure: def("treasure", "听音寻宝", "🗝️", "catch", "word", 2, "听发音，打开写着正确单词的宝箱。"),
  spot: def("spot", "找错词", "🔍", "catch", "word", 2, "找出拼错的那个词。"),
  flash: def("flash", "闪词快答", "⚡", "catch", "word", 2, "单词只闪现一秒，快速选出它的意思。"),
  match: def("match", "词义连连看", "🃏", "match", "word", 2, "点一个单词再点它的释义，配对消除。"),
  memory: def("memory", "记忆星图", "✨", "match", "word", 2, "翻开两颗星，配对单词和释义。"),
  crush: def("crush", "词义消消乐", "🍬", "match", "word", 2, "交换相邻方块，让单词和释义配对。"),
  domino: def("domino", "单词多米诺", "🁣", "match", "word", 2, "用词义相连的骨牌接成一条链。"),
  feed: def("feed", "词义投喂", "🍖", "match", "word", 2, "把单词拖给要吃的释义。"),
  snake: def("snake", "灵兽追猎", "🐍", "steer", "word", 3, "你就是灵兽：按顺序吃字母，躲开干扰。"),
  maze: def("maze", "迷雾迷宫", "🌫️", "steer", "word", 3, "在迷宫里按顺序收集字母，找到出口。"),
  echoMaze: def("echoMaze", "回声迷宫", "🕳️", "steer", "word", 3, "岔路口听发音，选对隧道。"),
  flight: def("flight", "雾海飞行", "🦋", "lane", "word", 3, "飞过三道门，选对单词的门穿过。"),
  earRun: def("earRun", "听音快跑", "👂", "lane", "word", 3, "听发音，滑向正确的跑道。"),
  parkour: def("parkour", "单词跑酷", "🏃", "lane", "word", 3, "看释义，跳过障碍穿过正确的词门。"),
  minecart: def("minecart", "拼词矿车", "⛏️", "lane", "word", 3, "切换轨道，按顺序收集字母。"),
  gatekeeper: def("gatekeeper", "语法守门人", "🚪", "lane", "sentence", 3, "选语法正确的句子，打开大门。"),
  wheel: def("wheel", "转盘咒语", "🎡", "timing", "word", 4, "转盘转动，停在下一个正确字母上。"),
  fishing: def("fishing", "字母钓鱼", "🎣", "timing", "word", 4, "字母游过，按顺序钓起来。"),
  breakout: def("breakout", "打砖块拼词", "🧱", "timing", "word", 4, "弹球打碎字母砖，按顺序拼出单词。"),
  towerDefense: def("towerDefense", "单词塔防", "🏰", "defense", "word", 4, "敌人顶着释义逼近，施放对应的单词击退。"),
  snowball: def("snowball", "雪球大战", "❄️", "defense", "word", 4, "朝正确释义的靶子扔雪球。"),
};

export const BATCH1_MINIGAMES: MinigameKey[] = [
  "spell", "fill", "anagram", "dictation",
  "jigsaw", "chain", "river", "sentenceRain",
];

export function isImplemented(key: string): key is MinigameKey {
  return key in MINIGAME_DEFS && MINIGAME_DEFS[key as MinigameKey].batch === 1;
}
```

```ts
// src/game/content/enemies.ts
import type { EnemyDef } from "../types";

export const DEFAULT_ENEMY: EnemyDef = {
  key: "mistling", name: "迷雾小妖", emoji: "🌫️",
  baseTimeSec: 30, timeScale: 1, decoys: 3, chargeIntervalMs: 12000, hazard: "shuffle",
};

export const ENEMIES: Record<string, EnemyDef> = {
  mistling: DEFAULT_ENEMY,
  confusling: { key: "confusling", name: "混淆兽", emoji: "🌀", baseTimeSec: 30, timeScale: 1, decoys: 5, chargeIntervalMs: 12000, hazard: "hide" },
  hastewasp: { key: "hastewasp", name: "急语蜂", emoji: "🐝", baseTimeSec: 20, timeScale: 0.8, decoys: 3, chargeIntervalMs: 10000, hazard: "shuffle" },
  ironhide: { key: "ironhide", name: "铁甲卫", emoji: "🛡️", baseTimeSec: 35, timeScale: 1.1, decoys: 3, chargeIntervalMs: 14000, hazard: "consume" },
  shadowlord: { key: "shadowlord", name: "遗忘魔王", emoji: "👹", baseTimeSec: 30, timeScale: 1, decoys: 4, chargeIntervalMs: 12000, hazard: "consume" },
};

export function enemyByKey(key: string | null | undefined): EnemyDef {
  return (key && ENEMIES[key]) || DEFAULT_ENEMY;
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx tsx --test src/game/content/minigames.test.ts`
Expected: PASS（4 tests）

- [ ] **Step 5: 提交（需授权）**

```bash
git add src/game/types.ts src/game/content/minigames.ts src/game/content/minigames.test.ts src/game/content/enemies.ts
git commit -m "feat(game): 领域类型、32 玩法目录与敌人图鉴"
```

### Task 3: 共享战斗外壳（core/battle.ts）

**Files:**
- Create: `src/game/core/battle.ts`
- Create: `src/game/core/battle.test.ts`

**Interfaces:**
- Produces: `BattleSkill`、`BattleState`、`createBattleState(input)`、`castCorrect(state, gold)`、`castWrong(state)`、`useSkill(state, skill)`、`tick(state, dtMs)`。
- 约定：`skills` 为每局剩余次数；`shieldActive` 表示护盾已激活、挡下一次失误；连击每满 3 触发合击（+2 金币、敌人晕眩 2 秒，晕眩期间蓄力暂停）；蓄力 12 秒（由敌人配置）开始 5 秒预警，预警结束 `hazardSeq+1` 供 UI 播放干扰；任意一次成功施法重置蓄力。

- [ ] **Step 1: 写失败测试**

```ts
// src/game/core/battle.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { createBattleState, castCorrect, castWrong, useSkill, tick } from "./battle";

const base = () => createBattleState({ maxHearts: 3, enemyHp: 10, shield: 1, hint: 1, slow: 1, chargeIntervalMs: 12000 });

test("初始状态", () => {
  const s = base();
  assert.equal(s.phase, "playing");
  assert.equal(s.hearts, 3);
  assert.equal(s.enemyHp, 10);
  assert.deepEqual(s.skills, { shield: 1, hint: 1, slow: 1 });
});

test("拼对：敌人扣血、连击与金币累加", () => {
  const s = castCorrect(base(), 2);
  assert.equal(s.enemyHp, 9);
  assert.equal(s.combo, 1);
  assert.equal(s.gold, 2);
  assert.equal(s.chargeMs, 0);
});

test("三连击触发合击：+2 金币并晕眩 2 秒", () => {
  let s = base();
  s = castCorrect(s, 1);
  s = castCorrect(s, 1);
  s = castCorrect(s, 1);
  assert.equal(s.combo, 3);
  assert.equal(s.gold, 5); // 1+1+1 + 2 合击
  assert.equal(s.stunMs, 2000);
});

test("敌人血量归零即通关", () => {
  let s = createBattleState({ maxHearts: 3, enemyHp: 1, shield: 0, hint: 0, slow: 0, chargeIntervalMs: 12000 });
  s = castCorrect(s, 1);
  assert.equal(s.phase, "cleared");
});

test("护盾挡下一次失误后消耗", () => {
  let s = base();
  s = useSkill(s, "shield");
  assert.equal(s.shieldActive, true);
  assert.equal(s.skills.shield, 0);
  s = castWrong(s);
  assert.equal(s.hearts, 3);
  assert.equal(s.shieldActive, false);
  s = castWrong(s);
  assert.equal(s.hearts, 2);
  assert.equal(s.combo, 0);
});

test("生命归零判负", () => {
  let s = createBattleState({ maxHearts: 1, enemyHp: 5, shield: 0, hint: 0, slow: 0, chargeIntervalMs: 12000 });
  s = castWrong(s);
  assert.equal(s.phase, "failed");
});

test("技能次数用完不可再用", () => {
  let s = base();
  s = useSkill(s, "slow");
  assert.equal(s.skills.slow, 0);
  const again = useSkill(s, "slow");
  assert.equal(again, s);
});

test("蓄力：12 秒进屋预警，5 秒后触发干扰", () => {
  let s = base();
  s = tick(s, 12000);
  assert.equal(s.chargePhase, "charging");
  s = tick(s, 5000);
  assert.equal(s.chargePhase, "idle");
  assert.equal(s.hazardSeq, 1);
});

test("晕眩期间蓄力暂停", () => {
  let s = base();
  s = tick(s, 6000);
  s = { ...s, stunMs: 2000 };
  s = tick(s, 2000);
  assert.equal(s.chargeMs, 6000);
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx tsx --test src/game/core/battle.test.ts`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现**

```ts
// src/game/core/battle.ts
export type BattleSkill = "shield" | "hint" | "slow";

export type BattleState = {
  phase: "playing" | "cleared" | "failed";
  hearts: number;
  maxHearts: number;
  enemyHp: number;
  enemyMaxHp: number;
  combo: number;
  comboMax: number;
  gold: number;
  skills: Record<BattleSkill, number>;
  shieldActive: boolean;
  chargeMs: number;
  chargeIntervalMs: number;
  chargePhase: "idle" | "charging";
  chargingMs: number;
  stunMs: number;
  hazardSeq: number;
};

const WINDUP_MS = 5000;

export function createBattleState(input: {
  maxHearts: number;
  enemyHp: number;
  shield: number;
  hint: number;
  slow: number;
  chargeIntervalMs: number;
}): BattleState {
  return {
    phase: "playing",
    hearts: input.maxHearts,
    maxHearts: input.maxHearts,
    enemyHp: input.enemyHp,
    enemyMaxHp: input.enemyHp,
    combo: 0,
    comboMax: 0,
    gold: 0,
    skills: { shield: input.shield, hint: input.hint, slow: input.slow },
    shieldActive: false,
    chargeMs: 0,
    chargeIntervalMs: input.chargeIntervalMs,
    chargePhase: "idle",
    chargingMs: 0,
    stunMs: 0,
    hazardSeq: 0,
  };
}

export function castCorrect(state: BattleState, gold: number): BattleState {
  if (state.phase !== "playing") return state;
  const combo = state.combo + 1;
  const fusion = combo % 3 === 0;
  const enemyHp = Math.max(0, state.enemyHp - 1);
  return {
    ...state,
    enemyHp,
    combo,
    comboMax: Math.max(state.comboMax, combo),
    gold: state.gold + Math.max(0, gold) + (fusion ? 2 : 0),
    stunMs: fusion ? state.stunMs + 2000 : state.stunMs,
    chargeMs: 0,
    chargePhase: "idle",
    chargingMs: 0,
    phase: enemyHp === 0 ? "cleared" : "playing",
  };
}

export function castWrong(state: BattleState): BattleState {
  if (state.phase !== "playing") return state;
  if (state.shieldActive) return { ...state, shieldActive: false, combo: 0 };
  const hearts = state.hearts - 1;
  return { ...state, hearts, combo: 0, phase: hearts <= 0 ? "failed" : "playing" };
}

export function useSkill(state: BattleState, skill: BattleSkill): BattleState {
  if (state.phase !== "playing") return state;
  if (state.skills[skill] <= 0) return state;
  if (skill === "shield" && state.shieldActive) return state;
  const skills = { ...state.skills, [skill]: state.skills[skill] - 1 };
  return skill === "shield" ? { ...state, skills, shieldActive: true } : { ...state, skills };
}

export function tick(state: BattleState, dtMs: number): BattleState {
  if (state.phase !== "playing") return state;
  if (state.stunMs > 0) {
    const stunMs = Math.max(0, state.stunMs - dtMs);
    return { ...state, stunMs };
  }
  if (state.chargePhase === "charging") {
    const chargingMs = state.chargingMs + dtMs;
    if (chargingMs >= WINDUP_MS) {
      return { ...state, chargePhase: "idle", chargeMs: 0, chargingMs: 0, hazardSeq: state.hazardSeq + 1 };
    }
    return { ...state, chargingMs };
  }
  const chargeMs = state.chargeMs + dtMs;
  if (chargeMs >= state.chargeIntervalMs) {
    return { ...state, chargeMs: 0, chargePhase: "charging", chargingMs: 0 };
  }
  return { ...state, chargeMs };
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx tsx --test src/game/core/battle.test.ts`
Expected: PASS（9 tests）

- [ ] **Step 5: 提交（需授权）**

```bash
git add src/game/core/battle.ts src/game/core/battle.test.ts
git commit -m "feat(game): 共享战斗外壳（生命/连击/合击/蓄力/技能）"
```

---

### Task 4: 组装引擎（spell / fill / anagram / dictation）

**Files:**
- Create: `src/game/engines/assemble.ts`
- Create: `src/game/engines/assemble.test.ts`

**Interfaces:**
- Produces: `AssembleVariant`、`AssembleUnit`、`AssembleRun`、`Tile`、`createAssembleRun(words, opts)`、`selectCard(run, wordId)`、`pickTile(run, tileId)`（返回 `{ run, outcome }`）、`undoPick(run)`、`completeCurrent(run)`、`failCurrent(run)`、`offerChallenge(run)`、`goldFor(unit)`、`hintUntil(run, ms)`。
- 规则：`spell` 手牌 3 张、需选卡、可选挑战卡；`fill` 隐藏奇数位字母（长度 1 时隐藏第 0 位），只拼缺失字母；`anagram`/`dictation` 只有当前单位、拼全词。

- [ ] **Step 1: 写失败测试**

```ts
// src/game/engines/assemble.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createAssembleRun, selectCard, pickTile, undoPick,
  completeCurrent, failCurrent, offerChallenge, goldFor,
} from "./assemble";
import type { WordEntry } from "../types";

const words: WordEntry[] = [
  { id: "a", text: "cat", meaning: "猫" },
  { id: "b", text: "apple", meaning: "苹果" },
  { id: "c", text: "dog", meaning: "狗" },
  { id: "d", text: "banana", meaning: "香蕉" },
];
const challenges: WordEntry[] = [{ id: "x", text: "elephant", meaning: "大象" }];

function pickChars(run: any, chars: string[]) {
  let r = run;
  let outcome = "pending";
  for (const ch of chars) {
    const tile = r.tiles.find((t: any) => t.ch === ch && !r.picked.includes(t.id));
    if (!tile) throw new Error("no tile " + ch);
    const res = pickTile(r, tile.id);
    r = res.run;
    outcome = res.outcome;
  }
  return { run: r, outcome };
}

test("spell 初始手牌 3 张，需先选卡", () => {
  const run = createAssembleRun(words, { variant: "spell", decoys: 3 });
  assert.equal(run.hand.length, 3);
  assert.equal(run.current, null);
});

test("spell 选卡后拼对整词", () => {
  let run = createAssembleRun(words, { variant: "spell", decoys: 3 });
  run = selectCard(run, "a");
  assert.equal(run.current?.wordId, "a");
  const res = pickChars(run, ["c", "a", "t"]);
  assert.equal(res.outcome, "word");
});

test("拼错顺序返回 wrong", () => {
  let run = createAssembleRun(words, { variant: "spell", decoys: 3 });
  run = selectCard(run, "a");
  const res = pickChars(run, ["a", "c", "t"]);
  assert.equal(res.outcome, "wrong");
});

test("撤回移除最后一张", () => {
  let run = createAssembleRun(words, { variant: "spell", decoys: 3 });
  run = selectCard(run, "a");
  run = pickChars(run, ["c"]).run;
  run = undoPick(run);
  assert.equal(run.picked.length, 0);
});

test("失败单位退回队列（最多延后 2 位）", () => {
  let run = createAssembleRun(words, { variant: "spell", decoys: 3 });
  run = selectCard(run, "a");
  run = failCurrent(run);
  assert.ok(run.queue.some((u) => u.wordId === "a"));
});

test("fill 只拼缺失字母（奇数位）", () => {
  let run = createAssembleRun(words, { variant: "fill", decoys: 2 });
  // 自动选中 cat：隐藏 1、3 位 → 缺失 a
  assert.equal(run.current?.text, "cat");
  const res = pickChars(run, ["a"]);
  assert.equal(res.outcome, "word");
});

test("anagram/dictation 自动选中当前词", () => {
  const run = createAssembleRun(words, { variant: "dictation", decoys: 3 });
  assert.equal(run.current?.wordId, "a");
});

test("挑战卡在连击后加入手牌且成功不占词池", () => {
  let run = createAssembleRun(words, { variant: "spell", decoys: 3 }, challenges);
  run = offerChallenge(run);
  assert.ok(run.hand.some((u) => u.challenge));
  run = selectCard(run, "x");
  assert.equal(run.current?.challenge, true);
  run = completeCurrent(run);
  assert.equal(run.queue.some((u) => u.wordId === "x"), false);
});

test("金币按词长", () => {
  const run = createAssembleRun(words, { variant: "spell", decoys: 3 });
  assert.equal(goldFor({ ...run.hand[0], text: "cat" } as any), 1);
  assert.equal(goldFor({ ...run.hand[0], text: "banana" } as any), 2);
  assert.equal(goldFor({ ...run.hand[0], text: "dangerous" } as any), 3);
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx tsx --test src/game/engines/assemble.test.ts`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现**

```ts
// src/game/engines/assemble.ts
import type { WordEntry } from "../types";
import { spellGold } from "../core/rewards";

export type AssembleVariant = "spell" | "fill" | "anagram" | "dictation";
export type Tile = { id: number; ch: string };
export type AssembleUnit = { wordId: string; text: string; meaning: string; challenge: boolean };

export type AssembleRun = {
  variant: AssembleVariant;
  queue: AssembleUnit[];
  hand: AssembleUnit[];
  challengeQueue: AssembleUnit[];
  current: AssembleUnit | null;
  holes: number[];
  tiles: Tile[];
  picked: number[];
  hintUntilMs: number;
};

const ALPHA = "abcdefghijklmnopqrstuvwxyz".split("");

function normalize(text: string) {
  return text.toLowerCase().replace(/[^a-z]/g, "");
}

function toUnit(w: WordEntry, challenge = false): AssembleUnit {
  return { wordId: w.id, text: w.text, meaning: w.meaning, challenge };
}

function holesFor(text: string): number[] {
  const len = text.length;
  if (len <= 1) return [0];
  const holes: number[] = [];
  for (let i = 1; i < len; i += 2) holes.push(i);
  return holes;
}

function buildTiles(letters: string[], decoys: number): Tile[] {
  const extra: string[] = [];
  const shuffled = [...ALPHA].sort(() => Math.random() - 0.5);
  for (const ch of shuffled) {
    if (extra.length >= decoys) break;
    if (!letters.includes(ch)) extra.push(ch);
  }
  return [...letters, ...extra]
    .map((ch, id) => ({ id, ch }))
    .sort(() => Math.random() - 0.5);
}

function startUnit(run: AssembleRun, unit: AssembleUnit, decoys: number): AssembleRun {
  const norm = normalize(unit.text);
  const letters = norm.split("");
  const holes = run.variant === "fill" ? holesFor(norm) : [];
  const expected = holes.length > 0 ? holes.map((i) => letters[i]) : letters;
  return {
    ...run,
    current: unit,
    holes,
    picked: [],
    tiles: buildTiles(expected, decoys),
    hintUntilMs: 0,
  };
}

export function createAssembleRun(
  words: WordEntry[],
  opts: { variant: AssembleVariant; decoys: number },
  challengeWords: WordEntry[] = [],
): AssembleRun {
  const queue = words.map((w) => toUnit(w));
  const challengeQueue = challengeWords.map((w) => toUnit(w, true));
  let run: AssembleRun = {
    variant: opts.variant,
    queue,
    hand: [],
    challengeQueue,
    current: null,
    holes: [],
    tiles: [],
    picked: [],
    hintUntilMs: 0,
  };
  if (opts.variant === "spell") {
    run.hand = run.queue.slice(0, 3);
    run.queue = run.queue.slice(3);
    return run;
  }
  if (run.queue.length === 0) return run;
  return startUnit({ ...run, queue: run.queue.slice(1) }, run.queue[0], opts.decoys);
}

export function selectCard(run: AssembleRun, wordId: string): AssembleRun {
  if (run.variant !== "spell" || run.current) return run;
  const unit = run.hand.find((u) => u.wordId === wordId);
  if (!unit) return run;
  const hand = run.hand.filter((u) => u.wordId !== wordId);
  return startUnit({ ...run, hand }, unit, 3);
}

export function pickTile(run: AssembleRun, tileId: number): { run: AssembleRun; outcome: "pending" | "word" | "wrong" } {
  if (!run.current) return { run, outcome: "pending" };
  if (run.picked.includes(tileId)) return { run, outcome: "pending" };
  const tile = run.tiles.find((t) => t.id === tileId);
  if (!tile) return { run, outcome: "pending" };
  const picked = [...run.picked, tileId];
  const norm = normalize(run.current.text);
  const expected = run.holes.length > 0 ? run.holes.map((i) => norm[i]) : norm.split("");
  if (picked.length < expected.length) return { run: { ...run, picked }, outcome: "pending" };
  const guess = picked.map((id) => run.tiles.find((t) => t.id === id)!.ch).join("");
  return { run: { ...run, picked }, outcome: guess === expected.join("") ? "word" : "wrong" };
}

export function undoPick(run: AssembleRun): AssembleRun {
  if (run.picked.length === 0) return run;
  return { ...run, picked: run.picked.slice(0, -1) };
}

export function completeCurrent(run: AssembleRun): AssembleRun {
  if (!run.current) return run;
  const next: AssembleRun = { ...run, current: null, picked: [], tiles: [], holes: [] };
  if (run.variant === "spell") {
    const hand = [...next.hand, ...next.queue.slice(0, Math.max(0, 3 - next.hand.length))];
    return { ...next, hand, queue: next.queue.slice(Math.max(0, 3 - next.hand.length)) };
  }
  if (next.queue.length === 0) return next;
  return startUnit({ ...next, queue: next.queue.slice(1) }, next.queue[0], 3);
}

export function failCurrent(run: AssembleRun): AssembleRun {
  if (!run.current) return run;
  if (run.current.challenge) {
    return completeCurrent({ ...run, current: null, picked: [], tiles: [], holes: [] });
  }
  const requeue = [...run.queue];
  requeue.splice(Math.min(2, requeue.length), 0, run.current);
  const next: AssembleRun = { ...run, current: null, picked: [], tiles: [], holes: [], queue: requeue };
  if (run.variant === "spell") {
    const hand = next.hand;
    return { ...next, hand };
  }
  if (next.queue.length === 0) return next;
  return startUnit({ ...next, queue: next.queue.slice(1) }, next.queue[0], 3);
}

export function offerChallenge(run: AssembleRun): AssembleRun {
  if (run.variant !== "spell" || run.challengeQueue.length === 0) return run;
  if (run.hand.some((u) => u.challenge) || run.current?.challenge) return run;
  const [next, ...rest] = run.challengeQueue;
  return { ...run, hand: [...run.hand, next], challengeQueue: rest };
}

export function goldFor(unit: AssembleUnit): number {
  return spellGold(normalize(unit.text).length) + (unit.challenge ? 5 : 0);
}

export function hintUntil(run: AssembleRun, ms: number, now: number): AssembleRun {
  return { ...run, hintUntilMs: now + ms };
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx tsx --test src/game/engines/assemble.test.ts`
Expected: PASS（9 tests）

- [ ] **Step 5: 提交（需授权）**

```bash
git add src/game/engines/assemble.ts src/game/engines/assemble.test.ts
git commit -m "feat(game): 组装引擎（拼词/缺字/乱序/听写）"
```

### Task 5: 排序引擎（jigsaw / chain / river / sentenceRain）

**Files:**
- Create: `src/game/engines/sequence.ts`
- Create: `src/game/engines/sequence.test.ts`

**Interfaces:**
- Produces: `SequenceVariant`、`SequenceUnit`、`SequenceRun`、`createSequenceRun(units, variant)`、`selectToken(run, token)`（返回 `{ run, outcome }`）、`completeSentence(run)`、`resetUnit(run)`、`hintUntil(run, ms, now)`、`nextToken(run)`。
- 规则：`jigsaw`/`river`/`sentenceRain` 的候选项是全部词块；`chain` 每步只给“正确词 + 2 个干扰词”。

- [ ] **Step 1: 写失败测试**

```ts
// src/game/engines/sequence.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createSequenceRun, selectToken, completeSentence, resetUnit, nextToken, hintUntil,
} from "./sequence";
import type { SequenceUnit } from "./sequence";

const units: SequenceUnit[] = [
  { wordId: "a", text: "I love my family.", meaning: "我爱我的家人。", tokens: ["I", "love", "my", "family"] },
  { wordId: "b", text: "She is my friend.", meaning: "她是我的朋友。", tokens: ["She", "is", "my", "friend"] },
];

test("jigsaw 初始候选项包含全部词块", () => {
  const run = createSequenceRun(units, "jigsaw");
  assert.equal(run.current?.wordId, "a");
  assert.deepEqual([...run.options].sort(), [...units[0].tokens].sort());
});

test("按语序点选，最后一块返回 sentence", () => {
  let run = createSequenceRun(units, "jigsaw");
  let outcome = "pending";
  for (const t of units[0].tokens) {
    const res = selectToken(run, t);
    run = res.run;
    outcome = res.outcome;
  }
  assert.equal(outcome, "sentence");
  assert.equal(nextToken(run), null);
});

test("点错词返回 wrong 且进度不变", () => {
  let run = createSequenceRun(units, "jigsaw");
  run = selectToken(run, "I").run;
  const res = selectToken(run, "family");
  assert.equal(res.outcome, "wrong");
  assert.deepEqual(res.run.built, ["I"]);
});

test("完成一句后进入下一句", () => {
  let run = createSequenceRun(units, "jigsaw");
  for (const t of units[0].tokens) run = selectToken(run, t).run;
  run = completeSentence(run);
  assert.equal(run.current?.wordId, "b");
  assert.deepEqual(run.built, []);
});

test("chain 每步给正确词加 2 个干扰词", () => {
  const run = createSequenceRun(units, "chain");
  assert.equal(run.options.length, 3);
  assert.ok(run.options.includes("I"));
});

test("resetUnit 清零进度", () => {
  let run = createSequenceRun(units, "river");
  run = selectToken(run, "I").run;
  run = resetUnit(run);
  assert.deepEqual(run.built, []);
});

test("sentenceRain 与 jigsaw 同一校验", () => {
  let run = createSequenceRun(units, "sentenceRain");
  const res = selectToken(run, "love");
  assert.equal(res.outcome, "wrong");
  run = selectToken(run, "I").run;
  assert.deepEqual(run.built, ["I"]);
});

test("提示时间窗", () => {
  const run = hintUntil(createSequenceRun(units, "jigsaw"), 1500, 1000);
  assert.equal(run.hintUntilMs, 2500);
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx tsx --test src/game/engines/sequence.test.ts`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现**

```ts
// src/game/engines/sequence.ts
export type SequenceVariant = "jigsaw" | "chain" | "river" | "sentenceRain";

export type SequenceUnit = {
  wordId: string;
  text: string;
  meaning: string;
  tokens: string[];
};

export type SequenceRun = {
  variant: SequenceVariant;
  queue: SequenceUnit[];
  current: SequenceUnit | null;
  built: string[];
  options: string[];
  hintUntilMs: number;
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function optionsFor(
  unit: SequenceUnit, variant: SequenceVariant, built: number, rest: SequenceUnit[],
): string[] {
  if (variant !== "chain") return shuffle(unit.tokens).filter((t) => !built || true);
  const correct = unit.tokens[built];
  const pool = rest.flatMap((u) => u.tokens).filter((t) => t !== correct);
  const decoys = [...new Set(pool)].slice(0, 2);
  return [correct, ...decoys];
}

function startUnit(run: SequenceRun, unit: SequenceUnit): SequenceRun {
  return {
    ...run,
    current: unit,
    built: [],
    options: optionsFor(unit, run.variant, 0, run.queue),
    hintUntilMs: 0,
  };
}

export function createSequenceRun(units: SequenceUnit[], variant: SequenceVariant): SequenceRun {
  if (units.length === 0) {
    return { variant, queue: [], current: null, built: [], options: [], hintUntilMs: 0 };
  }
  const [first, ...rest] = units;
  const run: SequenceRun = { variant, queue: rest, current: null, built: [], options: [], hintUntilMs: 0 };
  return startUnit(run, first);
}

export function nextToken(run: SequenceRun): string | null {
  if (!run.current) return null;
  return run.current.tokens[run.built.length] ?? null;
}

export function selectToken(run: SequenceRun, token: string): { run: SequenceRun; outcome: "pending" | "sentence" | "wrong" } {
  if (!run.current) return { run, outcome: "pending" };
  const expected = nextToken(run);
  if (token !== expected) return { run, outcome: "wrong" };
  const built = [...run.built, token];
  if (built.length === run.current.tokens.length) {
    return { run: { ...run, built }, outcome: "sentence" };
  }
  const options =
    run.variant === "chain"
      ? optionsFor(run.current, "chain", built.length, run.queue)
      : run.options.filter((t) => !built.includes(t) || t === expected);
  return { run: { ...run, built, options }, outcome: "pending" };
}

export function completeSentence(run: SequenceRun): SequenceRun {
  if (run.queue.length === 0) {
    return { ...run, current: null, built: [], options: [] };
  }
  const [next, ...rest] = run.queue;
  return startUnit({ ...run, queue: rest }, next);
}

export function resetUnit(run: SequenceRun): SequenceRun {
  if (!run.current) return run;
  return startUnit({ ...run }, run.current);
}

export function hintUntil(run: SequenceRun, ms: number, now: number): SequenceRun {
  return { ...run, hintUntilMs: now + ms };
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx tsx --test src/game/engines/sequence.test.ts`
Expected: PASS（8 tests）

- [ ] **Step 5: 提交（需授权）**

```bash
git add src/game/engines/sequence.ts src/game/engines/sequence.test.ts
git commit -m "feat(game): 排序引擎（拼碑/接龙/过河/拼图雨）"
```

---

### Task 6: FSRS 出词排序

**Files:**
- Create: `src/game/scheduler.ts`
- Create: `src/game/scheduler.test.ts`

**Interfaces:**
- Produces: `ProgressLite`、`orderWords<T extends { id: string; frequency?: number }>(words, progress, now)`（相对 import 使用）。
- 排序：到期（due ≤ now）→ 已学未到期 → 新词；同层内到期早优先、错词多优先；新词按 frequency 升序。

- [ ] **Step 1: 写失败测试**

```ts
// src/game/scheduler.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { orderWords } from "./scheduler";

const now = new Date("2026-12-04T12:00:00Z");
const words = [
  { id: "new1", frequency: 10 },
  { id: "due2", frequency: 1 },
  { id: "due1", frequency: 2 },
  { id: "later", frequency: 3 },
  { id: "new2", frequency: 5 },
];

test("到期 → 已学 → 新词", () => {
  const progress = [
    { wordId: "due2", due: new Date("2026-12-03T00:00:00Z"), reps: 2, wrongCount: 0 },
    { wordId: "due1", due: new Date("2026-12-04T00:00:00Z"), reps: 1, wrongCount: 1 },
    { wordId: "later", due: new Date("2026-12-10T00:00:00Z"), reps: 2, wrongCount: 3 },
  ];
  const ordered = orderWords(words, progress, now).map((w) => w.id);
  assert.deepEqual(ordered, ["due2", "due1", "later", "new2", "new1"]);
});

test("同层内错词多者优先", () => {
  const progress = [
    { wordId: "due2", due: new Date("2026-12-03T00:00:00Z"), reps: 2, wrongCount: 5 },
    { wordId: "due1", due: new Date("2026-12-03T00:00:00Z"), reps: 1, wrongCount: 1 },
  ];
  const ordered = orderWords([words[1], words[2]], progress, now).map((w) => w.id);
  assert.deepEqual(ordered, ["due2", "due1"]);
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx tsx --test src/game/scheduler.test.ts`
Expected: FAIL

- [ ] **Step 3: 实现**

```ts
// src/game/scheduler.ts
export type ProgressLite = {
  wordId: string;
  due: Date;
  reps: number;
  wrongCount: number;
};

export function orderWords<T extends { id: string; frequency?: number }>(
  words: T[],
  progress: ProgressLite[],
  now: Date,
): T[] {
  const byId = new Map(progress.map((p) => [p.wordId, p]));
  const tier = (w: T): number => {
    const p = byId.get(w.id);
    if (!p) return 2;
    return p.due.getTime() <= now.getTime() ? 0 : 1;
  };
  return [...words].sort((a, b) => {
    const ta = tier(a);
    const tb = tier(b);
    if (ta !== tb) return ta - tb;
    const pa = byId.get(a.id);
    const pb = byId.get(b.id);
    if (ta === 0) {
      const byDue = pa!.due.getTime() - pb!.due.getTime();
      return byDue !== 0 ? byDue : pb!.wrongCount - pa!.wrongCount;
    }
    if (ta === 1) return (pb?.wrongCount ?? 0) - (pa?.wrongCount ?? 0);
    return (a.frequency ?? 9999) - (b.frequency ?? 9999);
  });
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx tsx --test src/game/scheduler.test.ts`
Expected: PASS（2 tests）

- [ ] **Step 5: 提交（需授权）**

```bash
git add src/game/scheduler.ts src/game/scheduler.test.ts
git commit -m "feat(game): FSRS 出词排序适配器"
```

---

### Task 7: KET 世界编排 + 模板世界

**Files:**
- Create: `src/game/content/worlds.ts`
- Create: `src/game/content/worlds.test.ts`

**Interfaces:**
- Produces: `StageDef`、`ChapterDef`、`WorldDef`、`KET_WORD_TOTAL`、`KET_WORLD`、`templateWorld(courseCode, wordTotal)`、`worldForCourse(code)`。
- KET：8 章 30 普通关 + 8 BOSS；30 个普通关玩法互不重复；每章 `topics` 词数和 = 该章各关 `wordCount` 和；CHAPTER 词数总和 297。

- [ ] **Step 1: 写失败测试**

```ts
// src/game/content/worlds.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { KET_WORLD, KET_WORD_TOTAL, templateWorld } from "./worlds";
import { MINIGAME_DEFS } from "./minigames";

test("KET 共 8 章，30 个普通关 + 每章 1 个 BOSS", () => {
  assert.equal(KET_WORLD.chapters.length, 8);
  const stages = KET_WORLD.chapters.flatMap((c) => c.stages);
  assert.equal(stages.length, 30);
  for (const c of KET_WORLD.chapters) {
    assert.ok(c.boss.name.length > 0);
    assert.ok(c.hook.length >= 10);
  }
});

test("30 个普通关玩法互不重复", () => {
  const keys = KET_WORLD.chapters.flatMap((c) => c.stages.map((s) => s.minigame));
  assert.equal(keys.length, 30);
  assert.equal(new Set(keys).size, 30);
});

test("每关玩法都在目录中，词数 6-12", () => {
  for (const c of KET_WORLD.chapters) {
    for (const s of c.stages) {
      assert.ok(MINIGAME_DEFS[s.minigame]);
      assert.ok(s.wordCount >= 6 && s.wordCount <= 12, `${s.minigame}:${s.wordCount}`);
    }
  }
});

test("话题词数之和 = 关卡词数之和 = 章词数；全书 297 词", () => {
  let total = 0;
  for (const c of KET_WORLD.chapters) {
    const topicsSum = c.topics.reduce((n, t) => n + t.count, 0);
    const stageSum = c.stages.reduce((n, s) => n + s.wordCount, 0);
    assert.equal(topicsSum, stageSum, c.title);
    total += topicsSum;
  }
  assert.equal(total, KET_WORD_TOTAL);
  assert.equal(KET_WORD_TOTAL, 297);
});

test("模板世界：2 章，每章 3 关 + BOSS，词数守恒", () => {
  const w = templateWorld("primary", 55);
  assert.equal(w.chapters.length, 2);
  const sum = w.chapters.flatMap((c) => c.stages).reduce((n, s) => n + s.wordCount, 0);
  assert.equal(sum, 55);
  for (const c of w.chapters) assert.equal(c.stages.length, 3);
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx tsx --test src/game/content/worlds.test.ts`
Expected: FAIL

- [ ] **Step 3: 实现**

```ts
// src/game/content/worlds.ts
import type { BossGimmick, MinigameKey } from "../types";

export type StageDef = { minigame: MinigameKey; enemyKey: string; wordCount: number };
export type ChapterDef = {
  title: string;
  hook: string;
  topics: { name: string; count: number }[];
  boss: { name: string; gimmick: BossGimmick; enemyKey: string };
  stages: StageDef[];
};
export type WorldDef = { courseCode: string; title: string; chapters: ChapterDef[] };

export const KET_WORD_TOTAL = 297;

const s = (minigame: MinigameKey, enemyKey: string, wordCount: number): StageDef => ({ minigame, enemyKey, wordCount });

export const KET_WORLD: WorldDef = {
  courseCode: "ket",
  title: "遗忘雾 · KET 大陆",
  chapters: [
    {
      title: "午夜学园",
      hook: "你溜进午夜的校园：课桌长出了腿，黑板吞掉了名字，同学一个个变成粉笔人。",
      topics: [{ name: "家庭与朋友", count: 14 }, { name: "学校", count: 14 }],
      boss: { name: "无面校长", gimmick: "erase", enemyKey: "shadowlord" },
      stages: [s("spell", "confusling", 10), s("jigsaw", "hastewasp", 8), s("fill", "ironhide", 10)],
    },
    {
      title: "暴食厨房",
      hook: "食堂怪兽化了：汉堡长出獠牙，辣椒喷火，菜单上的菜会吃人。",
      topics: [{ name: "食物与饮料", count: 30 }],
      boss: { name: "暴食巨厨", gimmick: "devour", enemyKey: "shadowlord" },
      stages: [s("snake", "hastewasp", 10), s("feed", "mistling", 10), s("whack", "confusling", 10)],
    },
    {
      title: "颠倒镇",
      hook: "重力坏了：早上倒着走，刷牙引发地震，洗澡掀起海啸，全镇困在颠倒的日常里。",
      topics: [{ name: "日常活动", count: 28 }],
      boss: { name: "颠倒镇长", gimmick: "shuffle", enemyKey: "shadowlord" },
      stages: [s("memory", "mistling", 6), s("anagram", "confusling", 10), s("treasure", "hastewasp", 12)],
    },
    {
      title: "折叠迷城",
      hook: "街道像折纸一样折叠：转过街角就回到原点，地铁开进了怪兽的肚子。",
      topics: [{ name: "地点与旅行", count: 39 }],
      boss: { name: "迷宫巨像", gimmick: "fold", enemyKey: "shadowlord" },
      stages: [s("flight", "hastewasp", 10), s("domino", "mistling", 10), s("bubbles", "confusling", 9), s("chain", "ironhide", 10)],
    },
    {
      title: "风暴兽原",
      hook: "天气被驯成了猎兽：雷云追着人跑，龙卷风里住着巨兽，动物被闪电控制。",
      topics: [{ name: "动物", count: 18 }, { name: "天气与自然", count: 17 }],
      boss: { name: "雷暴兽王", gimmick: "thunder", enemyKey: "shadowlord" },
      stages: [s("earRun", "hastewasp", 9), s("letterRain", "confusling", 9), s("towerDefense", "ironhide", 8), s("match", "mistling", 9)],
    },
    {
      title: "空甲城堡",
      hook: "空铠甲在走廊巡逻，骑士的灵魂被锁在甲胄里，只有说出身体的名字才能解放他们。",
      topics: [{ name: "身体与健康", count: 19 }, { name: "衣着", count: 14 }],
      boss: { name: "缚甲骑士王", gimmick: "armor", enemyKey: "shadowlord" },
      stages: [s("crush", "ironhide", 11), s("minecart", "confusling", 11), s("echoMaze", "mistling", 11)],
    },
    {
      title: "褪色乐园",
      hook: "游乐场偷走了全世界的颜色：旋转木马是灰的，棉花糖是灰的，连笑声也是灰的。",
      topics: [{ name: "爱好与娱乐", count: 18 }, { name: "颜色与描述", count: 34 }],
      boss: { name: "灰白小丑", gimmick: "fade", enemyKey: "shadowlord" },
      stages: [
        s("flash", "confusling", 10), s("fishing", "mistling", 10), s("maze", "hastewasp", 10),
        s("snowball", "ironhide", 10), s("river", "confusling", 12),
      ],
    },
    {
      title: "永夜钟楼",
      hook: "时间停在零点：太阳不再升起，动词被冻结，人们连“跑”和“跳”都做不到。终章决战。",
      topics: [{ name: "时间与数字", count: 16 }, { name: "常见动词", count: 36 }],
      boss: { name: "遗忘魔王", gimmick: "zero", enemyKey: "shadowlord" },
      stages: [
        s("wheel", "confusling", 10), s("breakout", "ironhide", 10), s("spot", "hastewasp", 10),
        s("sentenceRain", "confusling", 10), s("dictation", "mistling", 12),
      ],
    },
  ],
};

export function templateWorld(courseCode: string, wordTotal: number): WorldDef {
  const half = Math.ceil(wordTotal / 2);
  const parts = [half, wordTotal - half];
  return {
    courseCode,
    title: `${courseCode} 大陆`,
    chapters: parts.map((total, i) => {
      const a = Math.ceil(total / 3);
      const b = Math.floor(total / 3);
      const c = total - a - b;
      return {
        title: i === 0 ? "迷雾草甸" : "回响山谷",
        hook: "遗忘雾漫过草甸，词语在风里碎裂。你踏进了这片大陆。",
        topics: [{ name: "基础词汇", count: total }],
        boss: { name: i === 0 ? "雾影守卫" : "回声巨像", gimmick: "erase" as BossGimmick, enemyKey: "shadowlord" },
        stages: [s("spell", "confusling", a), s("jigsaw", "hastewasp", b), s("fill", "ironhide", c)],
      };
    }),
  };
}

export function worldForCourse(code: string): WorldDef | null {
  if (code === "ket") return KET_WORLD;
  return null;
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx tsx --test src/game/content/worlds.test.ts`
Expected: PASS（5 tests）

- [ ] **Step 5: 提交（需授权）**

```bash
git add src/game/content/worlds.ts src/game/content/worlds.test.ts
git commit -m "feat(game): KET 8 章 30 关编排与模板世界"
```

### Task 8: Prisma 数据模型迁移

**Files:**
- Modify: `prisma/schema.prisma`

**Interfaces:**
- `Word` 新增 `topic String?`。
- `Stage` 新增 `enemyKey`、`chapterIndex`、`chapterTitle`、`minigame`、`mode`；`kind` 取值改为 `battle | boss`；删除 `requiredXp`。
- `StudySession` 新增 `maxHearts`、`heartsLost`、`enemyMaxHp`、`minigame`。

- [ ] **Step 1: 修改 schema**

```prisma
model Word {
  // …原有字段保持不变
  topic String?
}

model Stage {
  id           String  @id @default(uuid())
  courseId     String
  course       Course  @relation(fields: [courseId], references: [id], onDelete: Cascade)
  title        String
  sortOrder    Int     @default(0)
  kind         String  @default("battle") // battle | boss
  mode         String  @default("battle") // battle | boss
  minigame     String  @default("spell")
  enemyKey     String  @default("mistling")
  chapterIndex Int     @default(0)
  chapterTitle String?
  wordIds      Json
  progress     StageProgress[]
}

model StudySession {
  id          String    @id @default(uuid())
  userId      String
  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  courseId    String?
  type        String
  startedAt   DateTime  @default(now())
  endedAt     DateTime?
  correct     Int       @default(0)
  total       Int       @default(0)
  xpEarned    Int       @default(0)
  coinsEarned Int       @default(0)
  maxHearts   Int       @default(3)
  heartsLost  Int       @default(0)
  enemyMaxHp  Int?
  minigame    String?

  @@index([userId, startedAt])
}
```

- [ ] **Step 2: 推送并生成客户端**

Run: `npm run db:push`
Expected: 成功输出 “Your database is now in sync with your Prisma schema”
Run: `npm run db:generate`
Expected: 成功输出 “Generated Prisma Client”

- [ ] **Step 3: 提交（需授权）**

```bash
git add prisma/schema.prisma
git commit -m "feat(db): 关卡玩法字段与会话结算字段"
```

---

### Task 9: Seed 重构（按世界编排生成关卡）

**Files:**
- Modify: `prisma/seed.ts`（整体替换）

**Interfaces:**
- Consumes: `SEED_COURSES`（`prisma/seed-data.ts`）、`KET_WORLD`、`templateWorld`。
- 产出数据库：KET 每章 `3-5` 个普通关 + 1 个 BOSS，`chapterIndex/chapterTitle/minigame/enemyKey/mode` 齐全；其余课程 2 章模板；KET 297 词按话题顺序写入 `Word.topic`。
- 保留用户数据（User/StageProgress 会因 Stage 删除而级联清空——仅开发库可接受）。

- [ ] **Step 1: 替换 seed.ts**

```ts
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { SEED_COURSES } from "./seed-data";
import { KET_WORLD, templateWorld, type WorldDef } from "../src/game/content/worlds";

try {
  const envText = readFileSync(".env", "utf-8");
  for (const line of envText.split(/\r?\n/)) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1");
    }
  }
} catch {
  /* 没有 .env 也无妨 */
}

const prisma = new PrismaClient();

async function main() {
  await prisma.stage.deleteMany();
  await prisma.grammarQuestion.deleteMany();
  await prisma.word.deleteMany();
  await prisma.course.deleteMany();

  for (const c of SEED_COURSES) {
    const course = await prisma.course.create({
      data: {
        language: c.language,
        code: c.code,
        title: c.title,
        description: c.description,
        sortOrder: c.sortOrder,
        icon: c.icon,
      },
    });

    const world: WorldDef = c.code === "ket" ? KET_WORLD : templateWorld(c.code, c.words.length);
    const topics = world.chapters.flatMap((ch) => ch.topics);

    const words = [];
    let topicCursor = 0;
    let topicLeft = topics[0]?.count ?? 0;
    for (const w of c.words) {
      let topic: string | null = null;
      if (c.code === "ket" && topics.length > 0) {
        while (topicLeft === 0 && topicCursor < topics.length - 1) {
          topicCursor += 1;
          topicLeft = topics[topicCursor].count;
        }
        topic = topics[topicCursor]?.name ?? null;
        topicLeft -= 1;
      }
      words.push(
        await prisma.word.create({
          data: {
            courseId: course.id,
            lang: c.language,
            text: w.text,
            meaning: w.meaning,
            phonetic: w.phonetic,
            example: w.example,
            exampleMeaning: w.exampleMeaning,
            frequency: w.frequency,
            topic,
          },
        }),
      );
    }

    let sortOrder = 0;
    let wordCursor = 0;
    for (let ci = 0; ci < world.chapters.length; ci++) {
      const ch = world.chapters[ci];
      const chapterTotal = ch.topics.reduce((n, t) => n + t.count, 0);
      const chapterWords = words.slice(wordCursor, wordCursor + chapterTotal);
      wordCursor += chapterTotal;

      let chapterCursor = 0;
      for (let si = 0; si < ch.stages.length; si++) {
        const st = ch.stages[si];
        const slice = chapterWords.slice(chapterCursor, chapterCursor + st.wordCount);
        chapterCursor += st.wordCount;
        await prisma.stage.create({
          data: {
            courseId: course.id,
            title: `${ch.title}·${si + 1}`,
            sortOrder: sortOrder++,
            kind: "battle",
            mode: "battle",
            minigame: st.minigame,
            enemyKey: st.enemyKey,
            chapterIndex: ci,
            chapterTitle: ch.title,
            wordIds: slice.map((w) => w.id),
          },
        });
      }

      await prisma.stage.create({
        data: {
          courseId: course.id,
          title: `${ch.title}·BOSS`,
          sortOrder: sortOrder++,
          kind: "boss",
          mode: "boss",
          minigame: "spell",
          enemyKey: ch.boss.enemyKey,
          chapterIndex: ci,
          chapterTitle: ch.title,
          wordIds: chapterWords.map((w) => w.id),
        },
      });
    }

    for (const g of c.grammar) {
      await prisma.grammarQuestion.create({
        data: {
          courseId: course.id,
          lang: c.language,
          prompt: g.prompt,
          options: g.options,
          answer: g.answer,
          explanation: g.explanation,
        },
      });
    }

    console.log(`✓ ${c.title}: ${words.length} 词 / ${world.chapters.length} 章 / ${sortOrder} 关`);
  }
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
```

- [ ] **Step 2: 跑 seed 并核对数据**

Run: `npm run db:seed`
Expected: 输出 `✓ 剑桥 KET（A2）: 297 词 / 8 章 / 38 关`

Run:
```bash
node --env-file=.env -e "const{PrismaClient}=require('@prisma/client');const p=new PrismaClient();(async()=>{const c=await p.course.findFirst({where:{code:'ket'}});const stages=await p.stage.findMany({where:{courseId:c.id}});console.log('stages',stages.length,'boss',stages.filter(s=>s.mode==='boss').length);const words=await p.word.count({where:{courseId:c.id}});console.log('words',words);await p.$disconnect();})()"
```
Expected: `stages 38 boss 8` 与 `words 297`

- [ ] **Step 3: 提交（需授权）**

```bash
git add prisma/seed.ts
git commit -m "feat(seed): 按世界编排生成章节关卡"
```

### Task 10: 语灵技能改造 + 游戏服务（遭遇组装 / 权威结算）

**Files:**
- Modify: `src/lib/battle.ts`（仅 `petBattleKit` 与类型）
- Create: `src/game/content/petkit.test.ts`
- Modify: `package.json`（test 脚本追加 petkit 测试）
- Create: `src/lib/game-service.ts`

**Interfaces:**
- `petBattleKit(pet)` 返回 `{ emoji, name, level, extraHearts, shield, hint, hints, slow, skills }`：Lv4 额外生命；Lv1 护盾 1 次；Lv3 灵光 1 次（心情 ≥80 再 +1）；Lv5 时缓 1 次。`hints` 保留为 `hint` 的别名兼容旧组件。
- `buildEncounter(userId, stageId): Promise<EncounterConfig>`、`settleBattle(userId, sessionId, opts): Promise<Summary>`。

- [ ] **Step 1: 写失败测试**

```ts
// src/game/content/petkit.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { petBattleKit } from "../../lib/battle";

const pet = (level: number, mood = 50) => ({ species: "fox", name: "小语", level, mood });

test("Lv1：护盾 1 次、无灵光、无时缓", () => {
  const kit = petBattleKit(pet(1));
  assert.equal(kit.extraHearts, 0);
  assert.equal(kit.shield, 1);
  assert.equal(kit.hint, 0);
  assert.equal(kit.slow, 0);
});

test("Lv3：灵光 1 次；心情 ≥80 额外 +1", () => {
  assert.equal(petBattleKit(pet(3, 50)).hint, 1);
  assert.equal(petBattleKit(pet(3, 80)).hint, 2);
});

test("Lv4 额外生命，Lv5 解锁时缓", () => {
  assert.equal(petBattleKit(pet(4)).extraHearts, 1);
  assert.equal(petBattleKit(pet(5)).slow, 1);
});

test("hints 与 hint 保持一致（旧组件兼容）", () => {
  const kit = petBattleKit(pet(3, 80));
  assert.equal(kit.hints, kit.hint);
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx tsx --test src/game/content/petkit.test.ts`
Expected: FAIL（`hint`/`slow` 不存在或数值不符）

- [ ] **Step 3: 修改 petBattleKit**

```ts
// src/lib/battle.ts —— 替换 BattlePet 类型与 petBattleKit
export type BattlePet = {
  emoji: string;
  name: string;
  level: number;
  extraHearts: number;
  shield: number;
  hint: number;
  hints: number; // 兼容旧组件
  slow: number;
  skills: BattleSkill[];
};

type PetInput = { species: string; name: string; level: number; mood?: number };

export function petBattleKit(pet: PetInput): BattlePet {
  const species = PET_SPECIES.find((s) => s.key === pet.species) ?? PET_SPECIES[0];
  const extraHearts = pet.level >= 4 ? 1 : 0;
  const shield = 1;
  const hint = (pet.level >= 3 ? 1 : 0) + ((pet.mood ?? 0) >= 80 ? 1 : 0);
  const slow = pet.level >= 5 ? 1 : 0;

  const skills: BattleSkill[] = [
    { key: "companion", name: "出战陪伴", desc: "陪你一起闯关", icon: "🐾" },
    { key: "shield", name: "守护护盾", desc: "挡下一次失误", icon: "🛡️" },
  ];
  if (hint > 0) skills.push({ key: "hint", name: "灵光提示", desc: "显示当前单词", icon: "💡" });
  if (slow > 0) skills.push({ key: "slow", name: "时缓", desc: "本词限时 +8 秒", icon: "⏳" });
  if (extraHearts > 0) skills.push({ key: "hearts", name: "额外生命", desc: "本局多 1 颗心", icon: "❤️" });

  return {
    emoji: species.emoji, name: pet.name, level: pet.level,
    extraHearts, shield, hint, hints: hint, slow, skills,
  };
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx tsx --test src/game/content/petkit.test.ts`
Expected: PASS（4 tests）

- [ ] **Step 5: 实现 game-service.ts**

```ts
// src/lib/game-service.ts
import { prisma } from "./db";
import { ensurePet, awardXp, awardCoins, updateStreak, evaluateBadges, gainPetExp } from "./gamification";
import { petBattleKit } from "./battle";
import { enemyByKey } from "@/game/content/enemies";
import { MINIGAME_DEFS } from "@/game/content/minigames";
import { KET_WORLD } from "@/game/content/worlds";
import { orderWords } from "@/game/scheduler";
import { enemyHpFor, starsFor, battleRewards } from "@/game/core/rewards";
import type { EncounterConfig, MinigameKey, SentenceUnit, WordEntry } from "@/game/types";

const WORD_SELECT = {
  id: true, text: true, meaning: true, phonetic: true,
  example: true, exampleMeaning: true, frequency: true,
} as const;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function tokenize(sentence: string): string[] {
  return sentence.replace(/[.!?,;:]+$/g, "").split(/\s+/).filter(Boolean);
}

export async function buildEncounter(userId: string, stageId: string): Promise<EncounterConfig> {
  const stage = await prisma.stage.findUnique({ where: { id: stageId }, include: { course: true } });
  if (!stage) throw new Error("关卡不存在");

  const ids = ((stage.wordIds as string[]) ?? []).filter(Boolean);
  let pool = await prisma.word.findMany({ where: { id: { in: ids } }, select: WORD_SELECT });
  if (stage.mode === "boss" && pool.length > 12) pool = shuffle(pool).slice(0, 12);

  const progress = await prisma.userWordProgress.findMany({
    where: { userId, wordId: { in: pool.map((w) => w.id) } },
    select: { wordId: true, due: true, reps: true, wrongCount: true },
  });
  const ordered = orderWords(pool, progress, new Date());

  const def = MINIGAME_DEFS[stage.minigame as MinigameKey] ?? MINIGAME_DEFS.spell;
  const words: WordEntry[] = ordered.map((w) => ({
    id: w.id, text: w.text, meaning: w.meaning,
    phonetic: w.phonetic, example: w.example, exampleMeaning: w.exampleMeaning,
  }));

  const sentences: SentenceUnit[] =
    def.unit === "sentence"
      ? words
          .filter((w) => w.example)
          .map((w) => ({
            wordId: w.id,
            text: w.example!,
            meaning: w.exampleMeaning ?? w.meaning,
            tokens: tokenize(w.example!),
          }))
      : [];

  const unitCount = def.unit === "sentence" ? sentences.length : words.length;
  if (unitCount === 0) throw new Error("该关内容不足，请先补充例句或单词");

  let challengeWords: WordEntry[] = [];
  if (def.key === "spell") {
    const extra = await prisma.word.findMany({
      where: { courseId: stage.courseId, id: { notIn: pool.map((w) => w.id) } },
      orderBy: { frequency: "asc" },
      take: 5,
      select: WORD_SELECT,
    });
    challengeWords = extra.map((w) => ({
      id: w.id, text: w.text, meaning: w.meaning,
      phonetic: w.phonetic, example: w.example, exampleMeaning: w.exampleMeaning,
    }));
  }

  const pet = await ensurePet(userId);
  const kit = petBattleKit(pet);
  const maxHearts = 3 + kit.extraHearts;
  const enemy = enemyByKey(stage.enemyKey);
  const enemyMaxHp = enemyHpFor(unitCount);
  const bossGimmick =
    stage.mode === "boss"
      ? stage.course.code === "ket"
        ? KET_WORLD.chapters[stage.chapterIndex]?.boss.gimmick ?? "erase"
        : "erase"
      : null;

  const session = await prisma.studySession.create({
    data: {
      userId, courseId: stage.courseId, type: "word",
      maxHearts, enemyMaxHp, minigame: def.key,
    },
    select: { id: true },
  });

  return {
    sessionId: session.id,
    stageId: stage.id,
    stageTitle: stage.title,
    chapterTitle: stage.chapterTitle ?? stage.title,
    mode: stage.mode === "boss" ? "boss" : "battle",
    minigame: def.key,
    enemy,
    pet: { ...kit },
    maxHearts,
    enemyMaxHp,
    words,
    sentences,
    challengeWords,
    bossGimmick,
  };
}

const CHAPTER_BADGES: { shard: string; charm: string; title: string }[] = [
  { shard: "shard_ket_1", charm: "charm_midnight", title: "title_midnight" },
  { shard: "shard_ket_2", charm: "charm_kitchen", title: "title_kitchen" },
  { shard: "shard_ket_3", charm: "charm_upside", title: "title_upside" },
  { shard: "shard_ket_4", charm: "charm_fold", title: "title_fold" },
  { shard: "shard_ket_5", charm: "charm_storm", title: "title_storm" },
  { shard: "shard_ket_6", charm: "charm_armor", title: "title_armor" },
  { shard: "shard_ket_7", charm: "charm_fade", title: "title_fade" },
  { shard: "shard_ket_8", charm: "charm_zero", title: "title_zero" },
];

export async function settleBattle(
  userId: string,
  sessionId: string,
  opts: { stageId?: string | null; bonusGold?: number } = {},
) {
  const session = await prisma.studySession.findUnique({ where: { id: sessionId } });
  if (!session || session.userId !== userId) throw new Error("会话不存在");
  if (session.endedAt) {
    return { alreadyCompleted: true, cleared: session.correct > 0, stars: 0, xpEarned: session.xpEarned, coinsEarned: session.coinsEarned };
  }

  const maxHearts = session.maxHearts;
  const heartsLeft = Math.max(0, maxHearts - session.heartsLost);
  const enemyMaxHp = session.enemyMaxHp ?? Math.max(1, session.total);
  const cleared = session.correct >= enemyMaxHp && heartsLeft > 0;
  const stars = starsFor(heartsLeft, maxHearts, cleared);
  const bonusGold = Math.min(Math.max(0, opts.bonusGold ?? 0), session.correct * 5 + 20);
  const rewards = battleRewards(session.correct, stars, cleared, bonusGold);

  const [xpRes] = await Promise.all([
    awardXp(userId, rewards.xp),
    awardCoins(userId, rewards.coins),
  ]);
  const newStreak = await updateStreak(userId);
  const newBadges = await evaluateBadges(userId);
  const pet = await gainPetExp(userId, rewards.petExp, cleared ? 5 : -3);

  await prisma.studySession.update({
    where: { id: session.id },
    data: { endedAt: new Date(), xpEarned: rewards.xp, coinsEarned: rewards.coins },
  });

  let nextStage: { id: string; title: string } | null = null;
  let awarded: { code: string }[] = [];
  if (opts.stageId) {
    const stage = await prisma.stage.findUnique({ where: { id: opts.stageId } });
    if (stage && stage.courseId === session.courseId) {
      const existing = await prisma.stageProgress.findUnique({
        where: { userId_stageId: { userId, stageId: stage.id } },
      });
      const bestStars = Math.max(existing?.bestStars ?? 0, stars);
      await prisma.stageProgress.upsert({
        where: { userId_stageId: { userId, stageId: stage.id } },
        update: {
          attempts: { increment: 1 },
          stars,
          bestStars,
          clearedAt: bestStars > 0 ? existing?.clearedAt ?? new Date() : null,
        },
        create: {
          userId, stageId: stage.id, stars, bestStars,
          attempts: 1, clearedAt: bestStars > 0 ? new Date() : null,
        },
      });

      if (stage.mode === "boss" && cleared) {
        const set = CHAPTER_BADGES[stage.chapterIndex];
        if (set) {
          const codes = [set.shard, set.charm, set.title];
          const owned = await prisma.badge.findMany({ where: { userId, code: { in: codes } }, select: { code: true } });
          const ownedSet = new Set(owned.map((b) => b.code));
          const missing = codes.filter((code) => !ownedSet.has(code));
          if (missing.length > 0) {
            await prisma.badge.createMany({ data: missing.map((code) => ({ userId, code })), skipDuplicates: true });
            awarded = missing.map((code) => ({ code }));
          }
        }
      }

      const next = await prisma.stage.findFirst({
        where: { courseId: stage.courseId, sortOrder: { gt: stage.sortOrder } },
        orderBy: { sortOrder: "asc" },
        select: { id: true, title: true },
      });
      nextStage = next;
    }
  }

  return {
    cleared, stars, heartsLeft, heartsMax: maxHearts,
    correct: session.correct, total: session.total,
    accuracy: Math.round((session.correct / Math.max(1, session.total)) * 100),
    xpEarned: rewards.xp, coinsEarned: rewards.coins,
    leveledUp: xpRes.leveledUp, newLevel: xpRes.newLevel,
    newStreak,
    newBadges: newBadges.map((b) => ({ code: b.code, name: b.name, icon: b.icon })),
    awarded,
    pet: { level: pet.level, exp: pet.exp, expNeed: pet.expNeed, mood: pet.mood, leveledUp: pet.leveledUp, xpGain: rewards.petExp },
    nextStage,
  };
}
```

- [ ] **Step 6: 更新 npm test 脚本并跑全部游戏域测试**

```json
"test": "tsx --test src/game/core/rewards.test.ts src/game/core/battle.test.ts src/game/engines/assemble.test.ts src/game/engines/sequence.test.ts src/game/scheduler.test.ts src/game/content/minigames.test.ts src/game/content/worlds.test.ts src/game/content/petkit.test.ts"
```

Run: `npm test`
Expected: 全部 PASS

- [ ] **Step 7: 提交（需授权）**

```bash
git add src/lib/battle.ts src/lib/game-service.ts src/game/content/petkit.test.ts package.json
git commit -m "feat(game): 语灵技能充能 + 遭遇组装与权威结算服务"
```

---

### Task 11: API（遭遇 / 结算 / 复习上报护盾标记）

**Files:**
- Create: `src/app/api/game/encounter/route.ts`
- Create: `src/app/api/game/complete/route.ts`
- Modify: `src/app/api/review/word/route.ts`

**Interfaces:**
- `POST /api/game/encounter` body `{ stageId }` → `ok(EncounterConfig)`。
- `POST /api/game/complete` body `{ sessionId, stageId?, bonusGold? }` → `ok(Summary)`。
- `POST /api/review/word` 新增可选字段 `shielded`；错误且未护盾时 `StudySession.heartsLost` +1。

- [ ] **Step 1: 新增 encounter 路由**

```ts
// src/app/api/game/encounter/route.ts
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { buildEncounter } from "@/lib/game-service";

const schema = z.object({ stageId: z.string() });

export async function POST(req: Request) {
  const body = await readJson<z.infer<typeof schema>>(req);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail("参数错误");
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);
  try {
    const encounter = await buildEncounter(user.id, parsed.data.stageId);
    return ok(encounter);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "加载失败");
  }
}
```

- [ ] **Step 2: 新增 complete 路由**

```ts
// src/app/api/game/complete/route.ts
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { settleBattle } from "@/lib/game-service";

const schema = z.object({
  sessionId: z.string(),
  stageId: z.string().optional(),
  bonusGold: z.number().int().min(0).max(100).optional(),
});

export async function POST(req: Request) {
  const body = await readJson<z.infer<typeof schema>>(req);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail("参数错误");
  const user = await getCurrentUser();
  if (!user) return fail("请先登录", 401);
  try {
    const summary = await settleBattle(user.id, parsed.data.sessionId, {
      stageId: parsed.data.stageId ?? null,
      bonusGold: parsed.data.bonusGold,
    });
    return ok(summary);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "结算失败");
  }
}
```

- [ ] **Step 3: 复习上报支持护盾标记**

在 `src/app/api/review/word/route.ts`：
1. `schema` 增加 `shielded: z.boolean().optional()`，解构加入 `shielded`。
2. `studySession.update` 的 `data` 改为：

```ts
data: {
  total: { increment: 1 },
  correct: { increment: correct ? 1 : 0 },
  heartsLost: { increment: !correct && !shielded ? 1 : 0 },
},
```

- [ ] **Step 4: 构建校验**

Run: `npm run build`
Expected: 构建成功（若旧组件报错，记录并在 Task 17 删除旧组件后重跑）

- [ ] **Step 5: 提交（需授权）**

```bash
git add src/app/api/game src/app/api/review/word/route.ts
git commit -m "feat(api): 遭遇/结算接口与护盾复习上报"
```

### Task 12: 战斗外壳 BattleScreen

**Files:**
- Create: `src/components/battle/BattleScreen.tsx`

**Interfaces:**
- Props `{ stageId: string }`。
- Consumes：`POST /api/game/encounter`、`POST /api/review/word`、`POST /api/game/complete`；领域层 `createBattleState/castCorrect/castWrong/useSkill/tick`、`createAssembleRun` 系列、`createSequenceRun` 系列、`spellTimeSec`。
- 状态机：`loading → intro → playing → result`；结算请求只发一次；每题倒计时由外壳负责；成功施法重置蓄力；连击每 3 触发挑战卡（仅 spell）。

- [ ] **Step 1: 实现组件**

```tsx
// src/components/battle/BattleScreen.tsx
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { EncounterConfig } from "@/game/types";
import { MINIGAME_DEFS } from "@/game/content/minigames";
import { spellTimeSec } from "@/game/core/rewards";
import {
  createBattleState, castCorrect, castWrong, useSkill, tick, type BattleState,
} from "@/game/core/battle";
import {
  createAssembleRun, selectCard, pickTile, undoPick, completeCurrent, failCurrent,
  offerChallenge, goldFor, hintUntil, type AssembleRun, type AssembleVariant,
} from "@/game/engines/assemble";
import {
  createSequenceRun, selectToken, completeSentence, resetUnit, hintUntil as seqHintUntil,
  type SequenceRun, type SequenceVariant,
} from "@/game/engines/sequence";
import BattleHud from "./BattleHud";
import TrialIntroCard from "./TrialIntroCard";
import BattleResult from "./BattleResult";
import AssembleBoard from "./AssembleBoard";
import SequenceBoard from "./SequenceBoard";

type Phase = "loading" | "intro" | "playing" | "result";
type Run = AssembleRun | SequenceRun;
type ResultItem = { wordId: string; text: string; meaning: string; correct: boolean };

export default function BattleScreen({ stageId }: { stageId: string }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("loading");
  const [enc, setEnc] = useState<EncounterConfig | null>(null);
  const [battle, setBattle] = useState<BattleState | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [unitMsLeft, setUnitMsLeft] = useState(0);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<ResultItem[]>([]);
  const [summary, setSummary] = useState<any>(null);

  const battleRef = useRef<BattleState | null>(null);
  const runRef = useRef<Run | null>(null);
  const encRef = useRef<EncounterConfig | null>(null);
  const finishedRef = useRef(false);
  const lockedRef = useRef(false);

  useEffect(() => { battleRef.current = battle; }, [battle]);
  useEffect(() => { runRef.current = run; }, [run]);
  useEffect(() => { encRef.current = enc; }, [enc]);
  useEffect(() => { lockedRef.current = locked; }, [locked]);

  const engine = enc ? MINIGAME_DEFS[enc.minigame].engine : null;

  function unitMsFor(e: EncounterConfig, r: Run | null): number {
    if (!r || !r.current) return e.enemy.baseTimeSec * 1000;
    if (e.minigame === "jigsaw" || e.minigame === "chain" || e.minigame === "river" || e.minigame === "sentenceRain") {
      return e.enemy.baseTimeSec * 1000;
    }
    const len = r.current.text.replace(/[^a-zA-Z]/g, "").length;
    return spellTimeSec(len, e.enemy.timeScale) * 1000;
  }

  async function start() {
    setPhase("loading");
    setError("");
    setSummary(null);
    setResults([]);
    finishedRef.current = false;
    try {
      const res = await fetch("/api/game/encounter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stageId }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "加载失败");
      const data: EncounterConfig = json.data as EncounterConfig;
      const def = MINIGAME_DEFS[data.minigame];
      const nextBattle = createBattleState({
        maxHearts: data.maxHearts,
        enemyHp: data.enemyMaxHp,
        shield: data.pet.shield,
        hint: data.pet.hint,
        slow: data.pet.slow,
        chargeIntervalMs: data.enemy.chargeIntervalMs,
      });
      const nextRun: Run =
        def.engine === "assemble"
          ? createAssembleRun(data.words, { variant: data.minigame as AssembleVariant, decoys: data.enemy.decoys }, data.challengeWords)
          : createSequenceRun(data.sentences, data.minigame as SequenceVariant);
      setEnc(data);
      setBattle(nextBattle);
      setRun(nextRun);
      setUnitMsLeft(unitMsFor(data, nextRun));
      setPhase("intro");
    } catch (e: any) {
      setError(e.message || "加载失败");
      setPhase("result");
    }
  }

  useEffect(() => {
    void start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageId]);

  // 蓄力心跳
  useEffect(() => {
    if (phase !== "playing") return;
    const id = setInterval(() => {
      setBattle((b) => (b ? tick(b, 100) : b));
    }, 100);
    return () => clearInterval(id);
  }, [phase]);

  // 单题倒计时
  useEffect(() => {
    if (phase !== "playing" || locked) return;
    const id = setInterval(() => {
      setUnitMsLeft((ms) => Math.max(0, ms - 100));
    }, 100);
    return () => clearInterval(id);
  }, [phase, locked]);

  useEffect(() => {
    if (phase === "playing" && !lockedRef.current && unitMsLeft <= 0 && battleRef.current?.phase === "playing") {
      void handleTimeout();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unitMsLeft, phase]);

  async function review(wordId: string, correct: boolean, shielded = false) {
    const e = encRef.current;
    if (!e) return;
    fetch("/api/review/word", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: e.sessionId, wordId, correct, shielded }),
    }).catch(() => {});
  }

  function pushResult(item: ResultItem) {
    setResults((prev) => [...prev, item]);
  }

  function currentInfo(r: Run): { wordId: string; text: string; meaning: string } {
    const u = r.current!;
    return { wordId: u.wordId, text: u.text, meaning: u.meaning };
  }

  function lockBriefly() {
    setLocked(true);
    setTimeout(() => setLocked(false), 700);
  }

  function resetTimerFor(nextRun: Run) {
    const e = encRef.current;
    if (!e) return;
    setUnitMsLeft(unitMsFor(e, nextRun));
  }

  async function finish(cleared: boolean) {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const e = encRef.current;
    const b = battleRef.current;
    if (!e) return;
    try {
      const res = await fetch("/api/game/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: e.sessionId, stageId: e.stageId, bonusGold: b?.gold ?? 0 }),
      });
      const json = await res.json();
      setSummary(json.ok ? json.data : { cleared, stars: 0 });
    } catch {
      setSummary({ cleared, stars: 0 });
    }
    setPhase("result");
  }

  async function handleTimeout() {
    const b = battleRef.current;
    const r = runRef.current;
    const e = encRef.current;
    if (!b || !r || !e || !r.current) return;
    setLocked(true);
    const shielded = b.shieldActive;
    const nextBattle = castWrong(b);
    setBattle(nextBattle);
    pushResult({ ...currentInfo(r), correct: false });
    void review(r.current.wordId, false, shielded);
    const nextRun = e && MINIGAME_DEFS[e.minigame].engine === "assemble"
      ? failCurrent(r as AssembleRun)
      : resetUnit(r as SequenceRun);
    setRun(nextRun);
    resetTimerFor(nextRun);
    if (nextBattle.phase === "failed") await finish(false);
    else lockBriefly();
  }

  async function handleBoardOutcome(outcome: "word" | "sentence" | "wrong") {
    const b = battleRef.current;
    const r = runRef.current;
    const e = encRef.current;
    if (!b || !r || !e || !r.current || lockedRef.current) return;
    setLocked(true);

    if (outcome === "wrong") {
      const shielded = b.shieldActive;
      const nextBattle = castWrong(b);
      setBattle(nextBattle);
      pushResult({ ...currentInfo(r), correct: false });
      void review(r.current.wordId, false, shielded);
      const nextRun = MINIGAME_DEFS[e.minigame].engine === "assemble"
        ? failCurrent(r as AssembleRun)
        : resetUnit(r as SequenceRun);
      setRun(nextRun);
      resetTimerFor(nextRun);
      if (nextBattle.phase === "failed") await finish(false);
      else lockBriefly();
      return;
    }

    const unit = r.current;
    const gold = MINIGAME_DEFS[e.minigame].engine === "assemble"
      ? goldFor(unit as AssembleRun["current"] & object as any)
      : 2;
    const nextBattle = castCorrect(b, unit.challenge ? gold : gold);
    setBattle(nextBattle);
    pushResult({ ...currentInfo(r), correct: true });
    void review(unit.wordId, true);

    let nextRun: Run;
    if (MINIGAME_DEFS[e.minigame].engine === "assemble") {
      let ar = completeCurrent(r as AssembleRun);
      if (e.minigame === "spell" && nextBattle.combo > 0 && nextBattle.combo % 3 === 0) {
        ar = offerChallenge(ar);
      }
      nextRun = ar;
    } else {
      nextRun = completeSentence(r as SequenceRun);
    }
    setRun(nextRun);
    resetTimerFor(nextRun);

    if (nextBattle.phase === "cleared") await finish(true);
    else lockBriefly();
  }

  function handleSkill(skill: "shield" | "hint" | "slow") {
    const b = battleRef.current;
    const e = encRef.current;
    const r = runRef.current;
    if (!b || !e || !r || b.phase !== "playing") return;
    if (b.skills[skill] <= 0) return;
    setBattle(useSkill(b, skill));
    if (skill === "hint") {
      const until = Date.now() + 1500;
      setRun(e && MINIGAME_DEFS[e.minigame].engine === "assemble"
        ? hintUntil(r as AssembleRun, 1500, Date.now())
        : seqHintUntil(r as SequenceRun, 1500, Date.now()));
    }
    if (skill === "slow") {
      setUnitMsLeft((ms) => ms + 8000);
    }
  }

  // loading / image
  if (phase === "loading") {
    return <div className="grid place-items-center py-24 text-ink-soft"><div className="animate-pulse text-5xl">🐾</div><p className="mt-3">正在进入试炼…</p></div>;
  }

  if (error) {
    return (
      <div className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-black/5">
        <p className="text-sm text-red-500">{error}</p>
        <button onClick={() => router.push("/camp")} className="mt-4 rounded-2xl bg-brand-500 px-6 py-2.5 font-bold text-white">回营地</button>
      </div>
    );
  }

  if (phase === "intro" && enc) {
    return <TrialIntroCard enc={enc} onStart={() => { setPhase("playing"); setUnitMsLeft(unitMsFor(enc, run)); }} />;
  }

  if (phase === "result") {
    return (
      <BattleResult
        enc={enc}
        summary={summary}
        results={results}
        onRetry={() => void start()}
        onBack={() => router.push(enc ? `/worlds/${enc.stageId ? "" : ""}` || "/camp" : "/camp")}
      />
    );
  }

  if (!enc || !battle || !run) return null;

  const hintActive = "hintUntilMs" in run ? run.hintUntilMs > Date.now() : false;
  const def = MINIGAME_DEFS[enc.minigame];

  return (
    <div className="space-y-3">
      <BattleHud battle={battle} minigameName={`${def.icon} ${def.name}`} onSkill={handleSkill} />
      {engine === "assemble" ? (
        <AssembleBoard
          variant={enc.minigame as AssembleVariant}
          run={run as AssembleRun}
          hintActive={hintActive}
          hazardSeq={battle.hazardSeq}
          disabled={locked}
          onSelectCard={(wordId) => setRun(selectCard(run as AssembleRun, wordId))}
          onPickTile={(tileId) => {
            const res = pickTile(run as AssembleRun, tileId);
            setRun(res.run);
            if (res.outcome === "word" || res.outcome === "wrong") void handleBoardOutcome(res.outcome);
          }}
          onUndo={() => setRun(undoPick(run as AssembleRun))}
          onSpeak={() => {
            const text = (run as AssembleRun).current?.text;
            if (text) import("@/lib/tts").then((m) => m.speak(text));
          }}
        />
      ) : (
        <SequenceBoard
          variant={enc.minigame as SequenceVariant}
          run={run as SequenceRun}
          hintActive={hintActive}
          disabled={locked}
          onSelectToken={(token) => {
            const res = selectToken(run as SequenceRun, token);
            setRun(res.run);
            if (res.outcome === "sentence" || res.outcome === "wrong") void handleBoardOutcome(res.outcome);
          }}
        />
      )}
      <p className="text-center text-[11px] text-ink-soft">剩余时间 {Math.ceil(unitMsLeft / 1000)} 秒</p>
    </div>
  );
}
```

> 注：`BattleResult.onBack` 的目标路由在 Task 15 的页面上下文中确定；实现时改为接收父组件传入的 `backHref`（详见 Task 15 的修正说明），避免空字符串路由。

- [ ] **Step 2: 类型检查**

Run: `npx tsc --noEmit`
Expected: 仅允许出现“旧组件/未创建组件”的报错；本文件本身无类型错误（后续任务补齐组件后清零）。

- [ ] **Step 3: 提交（需授权）**

```bash
git add src/components/battle/BattleScreen.tsx
git commit -m "feat(ui): 战斗外壳状态机"
```

---

### Task 13: HUD / 提示卡 / 结算组件

**Files:**
- Create: `src/components/battle/BattleHud.tsx`
- Create: `src/components/battle/TrialIntroCard.tsx`
- Create: `src/components/battle/BattleResult.tsx`

**Interfaces:**
- `BattleHud({ battle, minigameName, onSkill })`：生命心形、敌方血条、连击、蓄力条、三个技能按钮（显示剩余次数，禁用态）。
- `TrialIntroCard({ enc, onStart })`：玩法图标/名称/一句话提示、敌人名与 emoji、语灵出战头像、开始按钮。
- `BattleResult({ enc, summary, results, onRetry, onBack })`：星级、拼对/总数、XP/金币/语灵经验、逐条解析、按钮。

- [ ] **Step 1: 实现 BattleHud**

```tsx
// src/components/battle/BattleHud.tsx
"use client";

import type { BattleState } from "@/game/core/battle";

export default function BattleHud({
  battle,
  minigameName,
  onSkill,
}: {
  battle: BattleState;
  minigameName: string;
  onSkill: (skill: "shield" | "hint" | "slow") => void;
}) {
  const hpPct = Math.max(0, Math.round((battle.enemyHp / Math.max(1, battle.enemyMaxHp)) * 100));
  const chargePct = battle.chargePhase === "charging"
    ? Math.round((battle.chargingMs / 5000) * 100)
    : Math.round((battle.chargeMs / Math.max(1, battle.chargeIntervalMs)) * 100);

  return (
    <div className="rounded-2xl bg-white/85 p-3 shadow-sm ring-1 ring-black/5 backdrop-blur">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-0.5 text-base">
          {Array.from({ length: battle.maxHearts }).map((_, i) => (
            <span key={i} className={i < battle.hearts ? "" : "grayscale opacity-30"}>❤️</span>
          ))}
          {battle.shieldActive && <span className="ml-1 text-xs font-bold text-sky-500">🛡️</span>}
        </div>
        <span className="text-[11px] font-bold text-ink-soft">{minigameName}</span>
        {battle.combo >= 2 ? (
          <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-extrabold text-orange-600">🔥 x{battle.combo}</span>
        ) : (
          <span className="text-[11px] text-ink-soft">连击</span>
        )}
      </div>

      <div className="mt-2 flex items-center gap-2">
        <span className="text-xs text-ink-soft">👾</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/10">
          <div className="h-full rounded-full bg-gradient-to-r from-red-400 to-red-600 transition-all" style={{ width: `${hpPct}%` }} />
        </div>
        <span className="text-[10px] font-bold text-ink-soft">{battle.enemyHp}/{battle.enemyMaxHp}</span>
      </div>

      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-black/10">
        <div className={`h-full rounded-full ${battle.chargePhase === "charging" ? "animate-pulse bg-amber-500" : "bg-sky-400"}`} style={{ width: `${Math.min(100, chargePct)}%` }} />
      </div>

      <div className="mt-2 flex justify-end gap-2">
        {(["shield", "hint", "slow"] as const).map((skill) => (
          <button
            key={skill}
            onClick={() => onSkill(skill)}
            disabled={battle.skills[skill] <= 0 || battle.phase !== "playing" || (skill === "shield" && battle.shieldActive)}
            className="rounded-full bg-cream px-3 py-1.5 text-xs font-bold text-ink shadow-sm ring-1 ring-black/5 active:scale-95 disabled:opacity-40"
          >
            {skill === "shield" ? "🛡️" : skill === "hint" ? "💡" : "⏳"} {battle.skills[skill]}
          </button>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 实现 TrialIntroCard**

```tsx
// src/components/battle/TrialIntroCard.tsx
"use client";

import type { EncounterConfig } from "@/game/types";
import { MINIGAME_DEFS } from "@/game/content/minigames";

export default function TrialIntroCard({ enc, onStart }: { enc: EncounterConfig; onStart: () => void }) {
  const def = MINIGAME_DEFS[enc.minigame];
  return (
    <div className="animate-pop rounded-3xl bg-white p-6 text-center shadow-lg ring-1 ring-black/5">
      <div className="text-6xl">{enc.pet.emoji}</div>
      <p className="mt-2 text-xs font-bold text-ink-soft">{enc.chapterTitle} · {enc.stageTitle}</p>
      <h1 className="mt-2 text-xl font-extrabold text-ink">{def.icon} {def.name}</h1>
      <p className="mt-2 text-sm text-ink-soft">{def.hint}</p>

      <div className="mt-4 flex items-center justify-center gap-3 rounded-2xl bg-cream/70 px-4 py-3">
        <span className="text-3xl">{enc.enemy.emoji}</span>
        <div className="text-left">
          <div className="text-sm font-bold text-ink">{enc.enemy.name}</div>
          <div className="text-[11px] text-ink-soft">{enc.mode === "boss" ? "章节 BOSS" : "拦路怪物"} · 生命 {enc.enemyMaxHp}</div>
        </div>
      </div>

      <button onClick={onStart} className="mt-5 w-full rounded-2xl bg-brand-500 py-3.5 text-lg font-extrabold text-white shadow-lg shadow-brand-500/30 active:scale-[0.98]">
        开始试炼 →
      </button>
    </div>
  );
}
```

- [ ] **Step 3: 实现 BattleResult**

```tsx
// src/components/battle/BattleResult.tsx
"use client";

import type { EncounterConfig } from "@/game/types";

type ResultItem = { wordId: string; text: string; meaning: string; correct: boolean };

export default function BattleResult({
  enc, summary, results, onRetry, onBack,
}: {
  enc: EncounterConfig | null;
  summary: any;
  results: ResultItem[];
  onRetry: () => void;
  onBack: () => void;
}) {
  const cleared = Boolean(summary?.cleared);
  const stars = summary?.stars ?? 0;
  return (
    <div className="animate-pop space-y-4">
      <div className="rounded-3xl bg-white p-6 text-center shadow-lg ring-1 ring-black/5">
        <div className={`text-6xl ${cleared ? "animate-float" : "animate-shake"}`}>{cleared ? "💀" : "👾"}</div>
        <h2 className={`mt-2 text-xl font-extrabold ${cleared ? "text-ink" : "text-red-500"}`}>
          {cleared ? "试炼通过！" : "试炼失败"}
        </h2>
        {cleared && (
          <div className="mt-3 flex justify-center gap-2 text-4xl">
            {[1, 2, 3].map((n) => (
              <span key={n} className={n <= stars ? "animate-star-in" : "grayscale opacity-25"} style={{ animationDelay: `${(n - 1) * 160}ms` }}>⭐</span>
            ))}
          </div>
        )}
        <div className="mt-3 flex items-center justify-center gap-4 text-sm text-ink-soft">
          <span>拼对 {results.filter((r) => r.correct).length}/{results.length}</span>
          {summary?.heartsLeft != null && <span>剩余生命 {summary.heartsLeft}</span>}
        </div>
        {summary && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Stat label="XP" value={`+${summary.xpEarned ?? 0}`} color="text-brand-600" />
            <Stat label="金币" value={`+${summary.coinsEarned ?? 0}`} color="text-amber-500" />
            <Stat label="语灵经验" value={`+${summary.pet?.xpGain ?? 0}`} color="text-mint-600" />
          </div>
        )}
        {summary?.awarded?.length > 0 && (
          <div className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm font-bold text-amber-700">
            🏆 获得 {summary.awarded.length} 个新收藏！
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <button onClick={onRetry} className="flex-1 rounded-2xl bg-brand-500 py-3 text-sm font-extrabold text-white shadow active:scale-95">
          {cleared ? "再试一次" : "重试本关"}
        </button>
        <button onClick={onBack} className="flex-1 rounded-2xl bg-white py-3 text-sm font-bold text-ink ring-1 ring-black/10 active:scale-95">
          返回
        </button>
      </div>

      {results.length > 0 && (
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
          <h3 className="font-bold text-ink">📖 本局解析</h3>
          <ul className="mt-2 divide-y divide-black/5">
            {results.map((r, i) => (
              <li key={`${r.wordId}-${i}`} className="flex items-start gap-2 py-2.5">
                <span className={`mt-0.5 text-sm ${r.correct ? "text-mint-600" : "text-red-500"}`}>{r.correct ? "✅" : "❌"}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink">{r.text}</p>
                  <p className="text-xs text-ink-soft">{r.meaning}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-xl bg-cream/60 py-2">
      <div className={`text-lg font-black ${color}`}>{value}</div>
      <div className="text-[11px] text-ink-soft">{label}</div>
    </div>
  );
}
```

- [ ] **Step 4: 提交（需授权）**

```bash
git add src/components/battle/BattleHud.tsx src/components/battle/TrialIntroCard.tsx src/components/battle/BattleResult.tsx
git commit -m "feat(ui): 战斗 HUD、试炼提示卡与结算面板"
```

### Task 14: 组装板与排序板

**Files:**
- Create: `src/components/battle/AssembleBoard.tsx`
- Create: `src/components/battle/SequenceBoard.tsx`

**Interfaces:**
- `AssembleBoard({ variant, run, hintActive, hazardSeq, disabled, onSelectCard, onPickTile, onUndo, onSpeak })`。
- `SequenceBoard({ variant, run, hintActive, disabled, onSelectToken })`。
- 敌人干扰：`hazardSeq` 变化时，组装板随机遮住 1 张字母牌 1.5 秒；排序板播放抖动（BOSS「抹字」等由该通道呈现）。

- [ ] **Step 1: 实现 AssembleBoard**

```tsx
// src/components/battle/AssembleBoard.tsx
"use client";

import { useEffect, useState } from "react";
import type { AssembleRun, AssembleVariant } from "@/game/engines/assemble";
import { spellGold } from "@/game/core/rewards";

export default function AssembleBoard({
  variant, run, hintActive, hazardSeq, disabled,
  onSelectCard, onPickTile, onUndo, onSpeak,
}: {
  variant: AssembleVariant;
  run: AssembleRun;
  hintActive: boolean;
  hazardSeq: number;
  disabled: boolean;
  onSelectCard: (wordId: string) => void;
  onPickTile: (tileId: number) => void;
  onUndo: () => void;
  onSpeak: () => void;
}) {
  const [hiddenId, setHiddenId] = useState<number | null>(null);

  useEffect(() => {
    if (!hazardSeq || run.tiles.length === 0) return;
    const free = run.tiles.filter((t) => !run.picked.includes(t.id));
    if (free.length === 0) return;
    const tile = free[Math.floor(Math.random() * free.length)];
    setHiddenId(tile.id);
    const timer = setTimeout(() => setHiddenId(null), 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hazardSeq]);

  const current = run.current;
  const norm = current ? current.text.toLowerCase().replace(/[^a-z]/g, "") : "";
  const letters = norm.split("");
  const pickedChars = run.picked.map((id) => run.tiles.find((t) => t.id === id)?.ch ?? "");
  const slots = letters.map((ch, i) => {
    if (run.variant === "fill" && run.holes.length > 0) {
      const hi = run.holes.indexOf(i);
      return hi >= 0 ? pickedChars[hi] ?? "" : ch;
    }
    return pickedChars[i] ?? "";
  });

  return (
    <div className="space-y-3">
      {variant === "spell" && !current && (
        <div className="space-y-2">
          {run.hand.length === 0 && <p className="rounded-2xl bg-white p-4 text-center text-sm text-ink-soft">本关单词已全部施放。</p>}
          {run.hand.map((unit) => (
            <button
              key={unit.wordId}
              onClick={() => onSelectCard(unit.wordId)}
              disabled={disabled}
              className={`flex w-full items-center justify-between rounded-2xl p-4 text-left shadow-sm ring-1 transition active:scale-[0.99] ${
                unit.challenge ? "bg-amber-50 ring-amber-300" : "bg-white ring-black/5"
              }`}
            >
              <div>
                <div className="font-extrabold text-ink">{unit.meaning}</div>
                <div className="mt-0.5 text-[11px] text-ink-soft">
                  {unit.text.replace(/[^a-zA-Z]/g, "").length} 字母 · 施法 +{spellGold(unit.text.length)} 金币
                </div>
              </div>
              <span className={`text-2xl ${unit.challenge ? "animate-float" : ""}`}>{unit.challenge ? "✨" : "⚔️"}</span>
            </button>
          ))}
        </div>
      )}

      {current && (
        <div className="rounded-3xl bg-white p-5 shadow-lg ring-1 ring-black/5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-ink-soft">{variant === "dictation" ? "听发音，把单词拼出来" : "拼出这个单词，向敌人施法"}</p>
              <h2 className="mt-1 text-2xl font-black text-ink">{current.meaning}</h2>
              {current.challenge && <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">金色挑战 · 成功 +5 金币</span>}
            </div>
            <button onClick={onSpeak} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-100 text-2xl active:scale-95" aria-label="播放发音">
              🔊
            </button>
          </div>

          {hintActive && <p className="mt-2 text-center text-xs font-bold text-amber-600">灵光提示：{current.text}</p>}

          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            {slots.map((ch, i) => (
              <span
                key={i}
                className={`grid h-11 w-9 place-items-center rounded-lg border-b-2 text-xl font-black uppercase ${
                  ch ? "border-brand-500 bg-brand-50 text-brand-700" : "border-black/20 bg-black/[0.02] text-ink-soft/40"
                }`}
              >
                {ch}
              </span>
            ))}
          </div>

          <div className="mt-3 flex justify-center">
            <button
              onClick={onUndo}
              disabled={disabled || run.picked.length === 0}
              className="rounded-full bg-black/5 px-4 py-1.5 text-xs font-bold text-ink-soft active:scale-95 disabled:opacity-40"
            >
              ⌫ 撤回
            </button>
          </div>
        </div>
      )}

      {current && (
        <div className={`grid grid-cols-5 gap-2 ${hiddenId != null ? "animate-shake" : ""}`}>
          {run.tiles.map((tile) => {
            const used = run.picked.includes(tile.id);
            const hidden = hiddenId === tile.id;
            return (
              <button
                key={tile.id}
                onClick={() => onPickTile(tile.id)}
                disabled={disabled || used || hidden}
                className={`aspect-square rounded-2xl text-2xl font-black uppercase shadow-sm transition active:scale-95 ${
                  used || hidden
                    ? "bg-black/[0.04] text-ink-soft/30 shadow-none"
                    : "bg-white text-ink ring-1 ring-black/10 hover:bg-brand-50"
                }`}
              >
                {hidden ? "🌫️" : tile.ch}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: 实现 SequenceBoard**

```tsx
// src/components/battle/SequenceBoard.tsx
"use client";

import type { SequenceRun, SequenceVariant } from "@/game/engines/sequence";

export default function SequenceBoard({
  variant, run, hintActive, disabled, onSelectToken,
}: {
  variant: SequenceVariant;
  run: SequenceRun;
  hintActive: boolean;
  disabled: boolean;
  onSelectToken: (token: string) => void;
}) {
  if (!run.current) {
    return <p className="rounded-2xl bg-white p-4 text-center text-sm text-ink-soft">本关句子已全部修复。</p>;
  }
  const next = run.current.tokens[run.built.length] ?? "";

  return (
    <div className="space-y-3">
      <div className="rounded-3xl bg-white p-5 shadow-lg ring-1 ring-black/5">
        <p className="text-xs text-ink-soft">把词块排成这句话</p>
        <h2 className="mt-1 text-lg font-black text-ink">{run.current.meaning}</h2>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {run.current.tokens.map((t, i) => (
            <span
              key={i}
              className={`rounded-lg px-2.5 py-1.5 text-sm font-bold ${
                i < run.built.length ? "bg-brand-50 text-brand-700" : "bg-black/[0.03] text-ink-soft/40"
              }`}
            >
              {i < run.built.length ? t : "___"}
            </span>
          ))}
        </div>

        {hintActive && <p className="mt-2 text-xs font-bold text-amber-600">灵光提示：下一个是 “{next}”</p>}
        {run.built.length > 0 && <p className="mt-2 text-xs text-ink-soft">已接：{run.built.join(" ")}</p>}
      </div>

      <div className={`flex flex-wrap justify-center gap-2 ${variant === "sentenceRain" ? "animate-float" : ""}`}>
        {run.options.map((token, i) => (
          <button
            key={`${token}-${i}`}
            onClick={() => onSelectToken(token)}
            disabled={disabled}
            className={`rounded-2xl px-4 py-3 text-base font-extrabold shadow-sm ring-1 active:scale-95 ${
              variant === "river"
                ? "rounded-full bg-sky-50 text-sky-800 ring-sky-200"
                : "bg-white text-ink ring-black/10"
            }`}
          >
            {token}
          </button>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: 提交（需授权）**

```bash
git add src/components/battle/AssembleBoard.tsx src/components/battle/SequenceBoard.tsx
git commit -m "feat(ui): 组装板与排序板（含干扰呈现）"
```

---

### Task 15: 战斗页路由 + 外壳修正

**Files:**
- Create: `src/app/(app)/battle/[stageId]/page.tsx`
- Modify: `src/components/battle/BattleScreen.tsx`

**Interfaces:**
- 页面组件读取 `params: Promise<{ stageId: string }>`，渲染 `<BattleScreen stageId={stageId} />`。
- 修正 1：`handleBoardOutcome` 的金币计算改为 `goldFor(unit as AssembleUnit)`，并调用 `castCorrect(b, gold)`（删除 `unit.challenge ? gold : gold` 的重复表达式）。
- 修正 2：结算页“返回”固定回 `/camp`（避免空路由）。

- [ ] **Step 1: 新增页面**

```tsx
// src/app/(app)/battle/[stageId]/page.tsx
import BattleScreen from "@/components/battle/BattleScreen";

export default async function BattlePage({ params }: { params: Promise<{ stageId: string }> }) {
  const { stageId } = await params;
  return (
    <div className="pb-4">
      <BattleScreen stageId={stageId} />
    </div>
  );
}
```

- [ ] **Step 2: 修正 BattleScreen**

1) import 增加类型：

```ts
import { goldFor, type AssembleRun, type AssembleUnit, type AssembleVariant } from "@/game/engines/assemble";
```

2) `handleBoardOutcome` 中替换金币与结算：

```ts
const unit = r.current;
const gold = MINIGAME_DEFS[e.minigame].engine === "assemble"
  ? goldFor(unit as AssembleUnit)
  : 2;
const nextBattle = castCorrect(b, gold);
```

3) 结算页返回：

```tsx
onBack={() => router.push("/camp")}
```

- [ ] **Step 3: 类型检查（允许旧组件报错）**

Run: `npx tsc --noEmit`
Expected: 无本任务相关错误；若报错集中在 `SpellBattleSession/GrammarBossSession`，留待 Task 17 删除。

- [ ] **Step 4: 提交（需授权）**

```bash
git add "src/app/(app)/battle" src/components/battle/BattleScreen.tsx
git commit -m "feat(ui): 战斗页路由与外壳修正"
```

### Task 15A: 挑战词与结算修正（评审补充，必须在 Task 16 之前完成）

**Files:**
- Modify: `src/game/core/battle.ts`
- Modify: `src/game/core/battle.test.ts`
- Modify: `src/components/battle/BattleScreen.tsx`
- Modify: `src/app/api/review/word/route.ts`

**为什么需要：** 挑战词按设计**不扣敌人血量**，只给金币与晕眩；同时结算依赖 `StudySession.correct` 等于“造成伤害的命中数”，因此挑战词不能计入 `correct`。另外要修掉三处时序问题：结算前必须等最后一题上报完成、结算使用本地最新战斗状态、拼词选卡后重置倒计时。

- [ ] **Step 1: 战斗核心新增挑战词结算**

```ts
// 追加到 src/game/core/battle.ts
export function castChallengeSuccess(state: BattleState): BattleState {
  if (state.phase !== "playing") return state;
  const combo = state.combo + 1;
  return {
    ...state,
    combo,
    comboMax: Math.max(state.comboMax, combo),
    gold: state.gold + 5,
    stunMs: state.stunMs + 3000,
    chargeMs: 0,
    chargePhase: "idle",
    chargingMs: 0,
  };
}
```

```ts
// 追加到 src/game/core/battle.test.ts（import 增加 castChallengeSuccess）
test("挑战词成功：+5 金币、晕眩 3 秒、不扣敌血", () => {
  const s = castChallengeSuccess(base());
  assert.equal(s.enemyHp, 10);
  assert.equal(s.gold, 5);
  assert.equal(s.stunMs, 3000);
  assert.equal(s.combo, 1);
});
```

Run: `npx tsx --test src/game/core/battle.test.ts`
Expected: PASS（10 tests）

- [ ] **Step 2: BattleScreen 修正**

1) import 增加 `castChallengeSuccess`。

2) `review` 改为可等待并携带标记：

```ts
async function review(
  wordId: string,
  correct: boolean,
  opts: { shielded?: boolean; challenge?: boolean } = {},
) {
  const e = encRef.current;
  if (!e) return;
  await fetch("/api/review/word", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionId: e.sessionId, wordId, correct,
      shielded: opts.shielded, challenge: opts.challenge,
    }),
  }).catch(() => {});
}
```

3) 所有 `void review(...)` 改为 `await review(...)`，并给失败上报传 `{ shielded }`。

4) `finish` 接收最新战斗状态，避免读到上一帧：

```ts
async function finish(cleared: boolean, bOverride?: BattleState | null) {
  if (finishedRef.current) return;
  finishedRef.current = true;
  const e = encRef.current;
  const b = bOverride ?? battleRef.current;
  if (!e) return;
  // …fetch /api/game/complete 使用 b?.gold，其余不变
}
```

调用处：`await finish(false, nextBattle)`、`await finish(true, nextBattle)`。

5) `handleBoardOutcome` 命中分支改为：

```ts
const unit = r.current;
const isChallenge = (unit as AssembleUnit).challenge === true;
const gold = MINIGAME_DEFS[e.minigame].engine === "assemble"
  ? goldFor(unit as AssembleUnit)
  : 2;
const nextBattle = isChallenge ? castChallengeSuccess(b) : castCorrect(b, gold);
setBattle(nextBattle);
pushResult({ ...currentInfo(r), correct: true });
await review(unit.wordId, true, { challenge: isChallenge });
```

> 注意：挑战成功不再调用 `castCorrect`，因此不会扣敌血；`goldFor` 的 +5 由 `castChallengeSuccess` 统一发放，避免重复。

6) 倒计时只在有当前单位时推进：

```ts
useEffect(() => {
  if (phase !== "playing" || locked) return;
  const id = setInterval(() => {
    if (!runRef.current?.current) return;
    setUnitMsLeft((ms) => Math.max(0, ms - 100));
  }, 100);
  return () => clearInterval(id);
}, [phase, locked]);
```

7) 拼词选卡后立即重置倒计时：

```tsx
onSelectCard={(wordId) => {
  const nextRun = selectCard(run as AssembleRun, wordId);
  setRun(nextRun);
  resetTimerFor(nextRun);
}}
```

- [ ] **Step 3: 复习上报排除挑战词命中**

`src/app/api/review/word/route.ts`：

```ts
const schema = z.object({
  sessionId: z.string(),
  wordId: z.string(),
  correct: z.boolean(),
  elapsedMs: z.number().optional(),
  shielded: z.boolean().optional(),
  challenge: z.boolean().optional(),
});
```

```ts
const { sessionId, wordId, correct, elapsedMs, shielded, challenge } = parsed.data;
```

```ts
prisma.studySession.update({
  where: { id: sessionId },
  data: {
    total: { increment: 1 },
    correct: { increment: correct && !challenge ? 1 : 0 },
    heartsLost: { increment: !correct && !shielded ? 1 : 0 },
  },
}),
```

- [ ] **Step 4: 重新跑测试与类型检查**

Run: `npm test`
Expected: 全部 PASS
Run: `npx tsc --noEmit`
Expected: 无本任务相关类型错误

- [ ] **Step 5: 提交（需授权）**

```bash
git add src/game/core/battle.ts src/game/core/battle.test.ts src/components/battle/BattleScreen.tsx src/app/api/review/word/route.ts
git commit -m "fix(game): 挑战词不造成伤害并修正结算时序"
```

---

### Task 16: 营地 / 世界地图 / 导航 / 旧路由重定向 / 试炼入口

**Files:**
- Create: `src/app/(app)/camp/page.tsx`
- Create: `src/app/(app)/worlds/[courseId]/page.tsx`
- Create: `src/app/(app)/trials/page.tsx`
- Modify: `src/components/BottomNav.tsx`
- Modify: `src/app/page.tsx`（已登录重定向 `/camp`）
- Modify: `src/app/(app)/dashboard/page.tsx`（重定向 `/camp`）
- Modify: `src/app/(app)/courses/page.tsx`（重定向 `/camp`）
- Modify: `src/app/(app)/courses/[id]/page.tsx`（重定向 `/worlds/[id]`）
- Modify: `src/app/(app)/learn/word/page.tsx`（按 `stageId` 重定向 `/battle/[stageId]`）
- Modify: `src/app/(app)/learn/boss/page.tsx`（同上）

**Interfaces:**
- 营地：继续冒险卡、世界卡片（星级进度）、语灵状态卡。
- 世界地图：按 `chapterIndex` 分组；上一关 ≥1 星才解锁下一关；未实装玩法显示“建设中”。
- 导航：`/camp` 冒险、`/pet` 语灵、`/trials` 试炼、`/profile` 档案。

- [ ] **Step 1: 营地页**

```tsx
// src/app/(app)/camp/page.tsx
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { xpProgress, ensurePet } from "@/lib/gamification";
import { petBattleKit, petExpForLevel } from "@/lib/battle";
import { MINIGAME_DEFS } from "@/game/content/minigames";

export default async function CampPage() {
  const user = (await getCurrentUser())!;
  const [pet, courses, stages, progressRows, lastSession] = await Promise.all([
    ensurePet(user.id),
    prisma.course.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.stage.findMany({
      select: { id: true, courseId: true, sortOrder: true, title: true, chapterTitle: true, minigame: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.stageProgress.findMany({ where: { userId: user.id }, select: { stageId: true, bestStars: true } }),
    prisma.studySession.findFirst({
      where: { userId: user.id, courseId: { not: null } },
      orderBy: { startedAt: "desc" },
      select: { courseId: true },
    }),
  ]);

  const kit = petBattleKit(pet);
  const xp = xpProgress(user.xp);
  const petNeed = petExpForLevel(pet.level);
  const byStage = new Map(progressRows.map((p) => [p.stageId, p.bestStars]));

  const world = courses.find((c) => c.id === lastSession?.courseId) ?? courses[0];
  const worldStages = stages.filter((s) => s.courseId === world?.id);
  let currentStage = worldStages[0];
  for (let i = 0; i < worldStages.length; i++) {
    const prevStars = i > 0 ? byStage.get(worldStages[i - 1].id) ?? 0 : 1;
    const unlocked = i === 0 || prevStars > 0;
    const stars = byStage.get(worldStages[i].id) ?? 0;
    if (unlocked && stars === 0) { currentStage = worldStages[i]; break; }
    if (i === worldStages.length - 1) currentStage = worldStages[i];
  }

  const worldStats = courses.map((c) => {
    const list = stages.filter((s) => s.courseId === c.id);
    const stars = list.reduce((n, s) => n + (byStage.get(s.id) ?? 0), 0);
    return { course: c, stages: list.length, stars, maxStars: list.length * 3 };
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-ink">冒险营地</h1>
        <p className="text-sm text-ink-soft">
          {user.streak > 0 ? `已连续冒险 ${user.streak} 天` : "准备出发"} · Lv.{xp.level} · 🪙 {user.coins}
        </p>
      </div>

      {world && (
        <Link href={`/worlds/${world.id}`} className="block overflow-hidden rounded-3xl bg-gradient-to-br from-ink to-ink-soft p-5 text-white shadow-lg">
          <div className="flex items-center justify-between text-xs opacity-80">
            <span>{world.icon} {world.title}</span>
            <span>Lv.{xp.level}</span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider opacity-70">继续冒险</div>
              <div className="mt-1 text-2xl font-black">{currentStage?.title ?? "选择世界"}</div>
              {currentStage && <div className="mt-1 text-xs opacity-80">{MINIGAME_DEFS[currentStage.minigame as keyof typeof MINIGAME_DEFS]?.name ?? "试炼"}</div>}
            </div>
            <div className="animate-float text-5xl">{kit.emoji}</div>
          </div>
          <div className="mt-4 rounded-2xl bg-brand-500 py-3.5 text-center text-lg font-extrabold shadow-lg shadow-brand-500/30">继续冒险 →</div>
        </Link>
      )}

      <div>
        <h2 className="mb-2 text-sm font-bold text-ink-soft">选择世界</h2>
        <div className="space-y-2.5">
          {worldStats.map(({ course, stages: count, stars, maxStars }) => (
            <Link key={course.id} href={`/worlds/${course.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 active:scale-[0.99]">
              <span className="text-3xl">{course.icon}</span>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-ink">{course.title}</span>
                  <span className="text-xs font-bold text-amber-500">⭐ {stars}/{maxStars}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${maxStars ? Math.round((stars / maxStars) * 100) : 0}%` }} />
                </div>
                <div className="mt-1 text-[10px] text-ink-soft">{count} 关 · {course.description.slice(0, 22)}…</div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <Link href="/pet" className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <span className="text-4xl">{kit.emoji}</span>
        <div className="flex-1">
          <div className="font-bold text-ink">{kit.name} <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] text-brand-600">Lv.{pet.level}</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/10">
            <div className="h-full rounded-full bg-gradient-to-r from-mint-400 to-mint-600" style={{ width: `${Math.min(100, (pet.exp / petNeed) * 100)}%` }} />
          </div>
          <div className="mt-1 text-[10px] text-ink-soft">心情 {pet.mood} · 🛡️{kit.shield} 💡{kit.hint} ⏳{kit.slow}</div>
        </div>
      </Link>
    </div>
  );
}
```

- [ ] **Step 2: 世界地图页**

```tsx
// src/app/(app)/worlds/[courseId]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { MINIGAME_DEFS, isImplemented } from "@/game/content/minigames";
import { ENEMIES } from "@/game/content/enemies";
import { KET_WORLD } from "@/game/content/worlds";

export default async function WorldPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const user = (await getCurrentUser())!;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) notFound();

  const stages = await prisma.stage.findMany({ where: { courseId }, orderBy: { sortOrder: "asc" } });
  const progress = await prisma.stageProgress.findMany({
    where: { userId: user.id, stageId: { in: stages.map((s) => s.id) } },
    select: { stageId: true, bestStars: true },
  });
  const byStage = new Map(progress.map((p) => [p.stageId, p.bestStars]));

  const chapters = [...new Set(stages.map((s) => s.chapterIndex))].map((ci) => {
    const list = stages.filter((s) => s.chapterIndex === ci);
    const def = course.code === "ket" ? KET_WORLD.chapters[ci] : undefined;
    return {
      ci,
      title: list[0]?.chapterTitle ?? `第 ${ci + 1} 章`,
      hook: def?.hook ?? "遗忘雾漫过此地，词语在风里碎裂。",
      stars: list.reduce((n, s) => n + (byStage.get(s.id) ?? 0), 0),
      maxStars: list.length * 3,
      stages: list,
    };
  });

  const globalIndex = (id: string) => stages.findIndex((s) => s.id === id);
  const isUnlocked = (id: string) => {
    const i = globalIndex(id);
    if (i <= 0) return true;
    return (byStage.get(stages[i - 1].id) ?? 0) > 0;
  };

  return (
    <div className="space-y-5">
      <Link href="/camp" className="text-sm text-ink-soft">← 返回营地</Link>

      <div className="rounded-3xl bg-gradient-to-br from-brand-400 to-brand-600 p-5 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <span className="text-4xl">{course.icon}</span>
          <div>
            <h1 className="text-xl font-extrabold">{KET_WORLD.courseCode === course.code ? KET_WORLD.title : course.title}</h1>
            <p className="text-xs opacity-90">{course.description}</p>
          </div>
        </div>
      </div>

      {chapters.map((ch) => (
        <section key={ch.ci}>
          <div className="mb-2 flex items-end justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-ink">{ch.title}</h2>
              <p className="mt-0.5 text-[11px] text-ink-soft">{ch.hook}</p>
            </div>
            <span className="shrink-0 text-xs font-bold text-amber-500">⭐ {ch.stars}/{ch.maxStars}</span>
          </div>
          <div className="space-y-2">
            {ch.stages.map((s) => {
              const def = MINIGAME_DEFS[s.minigame as keyof typeof MINIGAME_DEFS];
              const enemy = ENEMIES[s.enemyKey] ?? ENEMIES.mistling;
              const stars = byStage.get(s.id) ?? 0;
              const unlocked = isUnlocked(s.id);
              const implemented = isImplemented(s.minigame);
              const inner = (
                <div className={`flex items-center gap-3 rounded-2xl p-3.5 shadow-sm ring-1 ring-black/5 ${unlocked ? "bg-white" : "bg-black/[0.03] opacity-70"}`}>
                  <span className="text-2xl">{!unlocked ? "🔒" : s.mode === "boss" ? "👹" : def?.icon ?? "⚔️"}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold text-ink">{s.title}</span>
                      {s.mode === "boss" && <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-[9px] font-bold text-red-600">BOSS</span>}
                      {!implemented && <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-[9px] text-ink-soft">建设中</span>}
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-soft">
                      {def?.name ?? s.minigame} · {enemy.emoji} {enemy.name}
                    </div>
                    {unlocked && (
                      <div className="mt-0.5 text-xs leading-none">
                        {[1, 2, 3].map((n) => <span key={n} className={n <= stars ? "" : "opacity-20"}>⭐</span>)}
                      </div>
                    )}
                  </div>
                  <span className="text-lg">{unlocked ? (stars > 0 ? "🏆" : "⚔️") : "🔒"}</span>
                </div>
              );
              if (!unlocked || !implemented) return <div key={s.id}>{inner}</div>;
              return <Link key={s.id} href={`/battle/${s.id}`} className="block active:scale-[0.99]">{inner}</Link>;
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: 试炼入口 + 导航**

```tsx
// src/app/(app)/trials/page.tsx
import Link from "next/link";

const TRIALS = [
  { href: "/learn/listen", icon: "🎧", title: "听音试炼", desc: "听发音辨单词" },
  { href: "/learn/grammar", icon: "✏️", title: "语法试炼", desc: "单选填空" },
  { href: "/learn/speaking", icon: "🎙️", title: "口语试炼", desc: "跟读发音评分" },
];

export default function TrialsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-ink">自由试炼</h1>
        <p className="text-sm text-ink-soft">不计入章节，按到期词与错词出题。</p>
      </div>
      <div className="space-y-3">
        {TRIALS.map((t) => (
          <Link key={t.href} href={t.href} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 active:scale-[0.99]">
            <span className="text-3xl">{t.icon}</span>
            <div>
              <div className="font-bold text-ink">{t.title}</div>
              <div className="text-xs text-ink-soft">{t.desc}</div>
            </div>
            <span className="ml-auto text-ink-soft">→</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
```

```tsx
// src/components/BottomNav.tsx —— TABS 替换
const TABS = [
  { href: "/camp", label: "冒险", icon: "🏕️" },
  { href: "/pet", label: "语灵", icon: "🐾" },
  { href: "/trials", label: "试炼", icon: "⚔️" },
  { href: "/profile", label: "档案", icon: "📜" },
];
```

- [ ] **Step 4: 旧路由重定向**

```tsx
// src/app/(app)/dashboard/page.tsx
import { redirect } from "next/navigation";
export default function Page() { redirect("/camp"); }
```

```tsx
// src/app/(app)/courses/page.tsx
import { redirect } from "next/navigation";
export default function Page() { redirect("/camp"); }
```

```tsx
// src/app/(app)/courses/[id]/page.tsx
import { redirect } from "next/navigation";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/worlds/${id}`);
}
```

```tsx
// src/app/(app)/learn/word/page.tsx
import { redirect } from "next/navigation";
export default async function Page({ searchParams }: { searchParams: Promise<{ stageId?: string }> }) {
  const sp = await searchParams;
  redirect(sp.stageId ? `/battle/${sp.stageId}` : "/camp");
}
```

```tsx
// src/app/(app)/learn/boss/page.tsx
import { redirect } from "next/navigation";
export default async function Page({ searchParams }: { searchParams: Promise<{ stageId?: string }> }) {
  const sp = await searchParams;
  redirect(sp.stageId ? `/battle/${sp.stageId}` : "/camp");
}
```

```tsx
// src/app/page.tsx —— 只改登录后的重定向目标
if (user) redirect("/camp");
```

- [ ] **Step 5: 构建验证**

Run: `npm run build`
Expected: 构建成功

- [ ] **Step 6: 提交（需授权）**

```bash
git add "src/app/(app)/camp" "src/app/(app)/worlds" "src/app/(app)/trials" src/components/BottomNav.tsx "src/app/(app)/dashboard" "src/app/(app)/courses" "src/app/(app)/learn/word" "src/app/(app)/learn/boss" src/app/page.tsx
git commit -m "feat(ui): 营地、世界地图、试炼入口与新导航"
```

---

### Task 17: 清理旧组件 + 全量验证与冒烟

**Files:**
- Delete: `src/components/SpellBattleSession.tsx`
- Delete: `src/components/GrammarBossSession.tsx`
- Modify: 残留引用（由 grep 决定）

**Interfaces:**
- 完成后：`npm test`、`npm run build` 全绿；KET 第一章 4 个节点（含 BOSS）可完整通关。

- [ ] **Step 1: 删除旧组件并清理引用**

Run:
```bash
rm src/components/SpellBattleSession.tsx src/components/GrammarBossSession.tsx
grep -rn "SpellBattleSession\|GrammarBossSession" src || true
grep -rn "/dashboard\|/courses" src --include=*.tsx || true
```
Expected: 无残留引用；若有，改为新路由（`/camp`、`/worlds/[id]`、`/battle/[id]`）。

- [ ] **Step 2: 全量测试与构建**

Run: `npm test`
Expected: 全部 PASS
Run: `npm run build`
Expected: 构建成功

- [ ] **Step 3: 重建数据**

Run: `npm run db:seed`
Expected: `✓ 剑桥 KET（A2）: 297 词 / 8 章 / 38 关`

- [ ] **Step 4: 启动开发服务器并冒烟**

Run: `npm run dev`（后台）
冒烟清单（逐一验证并截图/记录）：
1. 未登录访问 `/` → 落地页；登录后 → `/camp`。
2. `/camp` 显示继续冒险、5 个世界卡、语灵卡。
3. 进入 KET 世界地图：8 章；第一章 4 个节点（拼词/碎语拼碑/缺字补碑/BOSS）；后续章节显示“建设中”。
4. 通关流程（第一章）：
   - 拼词：手牌 3 选 1；拼对敌人扣血、连击、金币；拼错扣心；蓄力满触发遮牌；灵光显示完整单词；时缓 +8 秒。
   - 碎语拼碑：按语序点词块；错误扣心；整句完成敌人扣血；超时重置本句。
   - 缺字补碑：只拼缺失字母；错误扣心。
   - BOSS：敌方血量 12；至少验证「抹字」干扰与碎片/护符/称号发放。
5. 结算：星级、金币、解析、重试；“返回”回营地；进度与解锁在重新进入世界地图后生效。
6. 旧路由：`/dashboard`、`/courses`、`/learn/word?stageId=...`、`/learn/boss?stageId=...` 全部正确重定向。
7. 底部导航：冒险/语灵/试炼/档案 4 个入口；社区不在导航。

- [ ] **Step 5: 提交（需授权）**

```bash
git add -A
git commit -m "chore(game): 第一批完成——新战斗闭环落地并清理旧组件"
```

---

## 计划自查（写计划后已核对）

- **规格覆盖（第一批）**：共享外壳、组装引擎 4 种、排序引擎 4 种、KET 8 章编排、营地/世界地图/导航、遭遇与权威结算、护盾上报、章节 BOSS「抹字」、测试与冒烟——均有对应任务。
- **明确不在本批**：其余 24 种玩法（catch/match/steer/lane/timing/defense 引擎、8 种配置已预置但未实装）、图鉴/悬赏/进化/护符装备 UI、PET 词库、旧 `session/*` 与 `battle/complete` 退役、BOSS 其余 7 种招牌机制。它们属于第二至第四批，另有计划。
- **类型一致性**：`EncounterConfig`、`BattleState`、`AssembleRun`、`SequenceRun`、`Summary` 的字段在服务、外壳、面板中同名同型；金币结算统一走 `castCorrect(state, gold)`。
- **已知风险**：`BattleScreen` 首次实现包含一处金币计算占位式写法，Task 15 已给出精确修正；务必先完成任务 15 再跑构建。
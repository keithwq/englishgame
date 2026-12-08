// 纯领域层：Phaser 3 垂直切片关卡波次、故事分镜与装扮视觉映射（无 React / Phaser / Prisma 依赖）

import type { VoiceLanguage } from "@/lib/gameSettings";
import { resolvePetArtImage } from "./content/cosmetics";
import {
  AGE_TIER_META,
  buildBossStageWaves,
  getCampaignStagesForTier,
  getRebuttalStageRounds,
  getStoryStageBeats,
  type AgeTier,
  type BeeBeatMode,
  type BeeStoryBeat,
  type LevelCode,
  type NagWave,
  type RebuttalRound,
  type SpellTile,
  type WeakWordSeed,
  toLevelCode,
} from "./campaign";

export {
  toLevelCode,
  type BeeBeatMode,
  type BeeStoryBeat,
  type LevelCode,
  type NagWave,
  type RebuttalRound,
  type SpellTile,
  type WeakWordSeed,
};

export type PetPassive = {
  label: string;
  extraHints: number;
  startShield: number;
  chargeSpeedMult: number;
};

/** 判断是否处于实机战斗态（用于 lg: 以上宽屏激活左画布 + 右题卡双栏布局） */
export function isBattleSceneActive(
  screenMode: "title" | "chapter_card" | "playing",
  sceneKey: "world" | "bee" | "nag" | "rebuttal",
  hasResultModal: boolean,
): boolean {
  return (
    screenMode === "playing" &&
    !hasResultModal &&
    (sceneKey === "bee" || sceneKey === "nag" || sceneKey === "rebuttal")
  );
}

/** 结算弹窗与图鉴阅读弹窗：英文模式下隐藏中文，除非用户手动点开单句对照 */
export function shouldShowStoryLineZh(mode: "bilingual" | "en", peeked = false): boolean {
  return mode === "bilingual" || peeked;
}

/** 计算读题保护期剩余百分比（0..100） */
export function computeGracePct(remainingMs: number, totalMs: number): number {
  if (totalMs <= 0 || remainingMs <= 0) return 0;
  return Math.min(100, Math.round((remainingMs / totalMs) * 100));
}

/** 按分龄世界观与战斗题材生成语灵受击反馈短语 */
export function getPetHurtBubble(
  ageTier: AgeTier,
  voiceLang: VoiceLanguage = "zh",
  kind: "story" | "boss" = "story",
): string {
  if (voiceLang === "en") {
    switch (ageTier) {
      case "fairytale":
        return kind === "boss" ? "Whoa, too loud!" : "Ouch! Got stung!";
      case "campus":
        return "Defense shaken!";
      case "youth":
        return "Testimony shaken!";
      case "global":
        return "Argument countered!";
    }
  }
  switch (ageTier) {
    case "fairytale":
      return kind === "boss" ? "呜哇！好吵呀！" : "呜哇！被蛰到了！";
    case "campus":
      return "防线松动！";
    case "youth":
      return "证词动摇！";
    case "global":
      return "论点被击穿！";
  }
}

export type BubbleRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

/** 气泡坐标按画布安全边距 clamp，并与现有气泡做 AABB 防重叠避让 */
export function clampBubblePosition(params: {
  x: number;
  y: number;
  width: number;
  height: number;
  viewWidth: number;
  viewHeight: number;
  marginX?: number;
  minY?: number;
  maxY?: number;
  scrollX?: number;
  existingRects?: BubbleRect[];
}): { x: number; y: number; tailOffsetX: number } {
  const {
    x,
    y,
    width,
    height,
    viewWidth,
    viewHeight,
    marginX = 12,
    minY = 64,
    maxY = Math.max(80, viewHeight * 0.56),
    scrollX = 0,
    existingRects = [],
  } = params;

  const minCx = scrollX + marginX + width / 2;
  const maxCx = scrollX + viewWidth - marginX - width / 2;
  const clampedX =
    minCx <= maxCx
      ? Math.min(Math.max(x, minCx), maxCx)
      : scrollX + viewWidth / 2;

  const maxTail = Math.max(0, width / 2 - 14);
  const tailOffsetX = Math.min(Math.max(x - clampedX, -maxTail), maxTail);

  const lowY = minY + height / 2;
  const highY = Math.max(lowY, maxY - height / 2);
  let candidateY = Math.min(Math.max(y, lowY), highY);

  const overlaps = (cy: number) =>
    existingRects.some(
      (r) =>
        Math.abs(clampedX - r.x) < (width + r.width) / 2 + 6 &&
        Math.abs(cy - r.y) < (height + r.height) / 2 + 4,
    );

  if (overlaps(candidateY)) {
    const step = height + 8;
    let placed = false;
    for (let k = 1; k <= 4; k++) {
      const upY = candidateY - step * k;
      if (upY >= lowY && !overlaps(upY)) {
        candidateY = upY;
        placed = true;
        break;
      }
    }
    if (!placed) {
      for (let k = 1; k <= 3; k++) {
        const downY = candidateY + step * k;
        if (downY <= highY && !overlaps(downY)) {
          candidateY = downY;
          break;
        }
      }
    }
  }

  return { x: clampedX, y: candidateY, tailOffsetX };
}

export function getPetPassive(species: string): PetPassive {
  switch (species) {
    case "dragon":
      return { label: "炽焰守护 · 开局护盾", extraHints: 0, startShield: 1, chargeSpeedMult: 1 };
    case "cat":
      return { label: "夜行敏捷 · 敌速-20%", extraHints: 0, startShield: 0, chargeSpeedMult: 0.8 };
    case "owl":
      return { label: "学识之瞳 · 提示+2 · 敌速-10%", extraHints: 2, startShield: 0, chargeSpeedMult: 0.9 };
    case "unicorn":
      return { label: "虹光治愈 · 1盾 + 提示+1", extraHints: 1, startShield: 1, chargeSpeedMult: 1 };
    case "celestial":
      return { label: "星辉共鸣 · 1盾 · 提示+1 · 敌速-15%", extraHints: 1, startShield: 1, chargeSpeedMult: 0.85 };
    case "bee_spirit":
      return { label: "蜜罐洞察 · 提示+1 · 缓速10%", extraHints: 1, startShield: 0, chargeSpeedMult: 0.9 };
    case "nag_spirit":
      return { label: "碎念护盾 · 开局1盾", extraHints: 0, startShield: 1, chargeSpeedMult: 1 };
    case "firefly_spirit":
      return { label: "暖光缓速 · 敌速-15%", extraHints: 0, startShield: 0, chargeSpeedMult: 0.85 };
    case "clock_spirit":
      return { label: "时停掌控 · 敌速-20%", extraHints: 0, startShield: 0, chargeSpeedMult: 0.8 };
    case "cipher_spirit":
      return { label: "破译之瞳 · 提示+2", extraHints: 2, startShield: 0, chargeSpeedMult: 1 };
    case "riddle_spirit":
      return { label: "谜题反制 · 1盾 + 提示+1", extraHints: 1, startShield: 1, chargeSpeedMult: 1 };
    case "tribunal_spirit":
      return { label: "星海威压 · 1盾 · 敌速-15%", extraHints: 0, startShield: 1, chargeSpeedMult: 0.85 };
    case "hallway_cat_spirit":
      return { label: "潜行洞察 · 提示+1", extraHints: 1, startShield: 0, chargeSpeedMult: 0.95 };
    case "proctor_spirit":
      return { label: "考场守护 · 开局1盾", extraHints: 0, startShield: 1, chargeSpeedMult: 1 };
    case "witness_spirit":
      return { label: "双倍洞察 · 提示+2", extraHints: 2, startShield: 0, chargeSpeedMult: 1 };
    case "advocate_spirit":
      return { label: "辩护盾徽 · 1盾 + 提示+1", extraHints: 1, startShield: 1, chargeSpeedMult: 1 };
    case "airport_spirit":
      return { label: "从容航行 · 敌速-15%", extraHints: 0, startShield: 0, chargeSpeedMult: 0.85 };
    case "seminar_spirit":
      return { label: "实证之瞳 · 提示+2", extraHints: 2, startShield: 0, chargeSpeedMult: 1 };
    case "diplomat_spirit":
      return { label: "稳健谈判 · 1盾 + 提示+1", extraHints: 1, startShield: 1, chargeSpeedMult: 1 };
    case "summit_spirit":
      return { label: "国际视野 · 1盾 · 敌速-15%", extraHints: 0, startShield: 1, chargeSpeedMult: 0.85 };
    default:
      return { label: "灵巧洞察 · 提示+1", extraHints: 1, startShield: 0, chargeSpeedMult: 1 };
  }
}

export function getBeeStoryBeats(
  courseCode: string,
  petName: string,
  ageTier: AgeTier = "campus",
): BeeStoryBeat[] {
  return getStoryStageBeats("ch1_bee_meadow", courseCode, ageTier, petName);
}

export function getNagWaves(courseCode: string, ageTier: AgeTier = "campus"): NagWave[] {
  return buildBossStageWaves("ch1_nag_bridge", courseCode, ageTier);
}

export function buildNagWavesWithWeakWords(
  courseCode: string,
  weakWords?: WeakWordSeed[],
  ageTier: AgeTier = "campus",
): NagWave[] {
  return buildBossStageWaves("ch1_nag_bridge", courseCode, ageTier, weakWords);
}

export type CourtyardShardWord = {
  word: string;
  meaning: string;
  emoji: string;
};

export type QuietMeaningChoice = {
  id: string;
  meaning: string;
  emoji: string;
  isCorrect: boolean;
};

const COURTYARD_SHARD_BANK: Record<LevelCode, CourtyardShardWord[]> = {
  primary: [
    { word: "star", meaning: "星星", emoji: "⭐" },
    { word: "moon", meaning: "月亮", emoji: "🌙" },
    { word: "honey", meaning: "蜂蜜", emoji: "🍯" },
  ],
  ket: [
    { word: "lantern", meaning: "灯笼", emoji: "🏮" },
    { word: "meadow", meaning: "草甸", emoji: "🌿" },
    { word: "breeze", meaning: "微风", emoji: "🍃" },
  ],
  middle: [
    { word: "sparkle", meaning: "闪烁", emoji: "✨" },
    { word: "whisper", meaning: "低语", emoji: "🌬️" },
    { word: "courage", meaning: "勇气", emoji: "🛡️" },
  ],
  high: [
    { word: "starlight", meaning: "星光", emoji: "🌟" },
    { word: "serenity", meaning: "静谧", emoji: "🌌" },
    { word: "harmony", meaning: "和谐", emoji: "🎶" },
  ],
};

export const EXTRA_AMBIENT_SHARDS: CourtyardShardWord[] = [
  { word: "comet", meaning: "彗星", emoji: "☄️" },
  { word: "brook", meaning: "小溪", emoji: "🏞️" },
  { word: "willow", meaning: "柳树", emoji: "🌳" },
];

export const ALL_COURTYARD_SHARD_WORDS: CourtyardShardWord[] = [
  ...COURTYARD_SHARD_BANK.primary,
  ...COURTYARD_SHARD_BANK.ket,
  ...COURTYARD_SHARD_BANK.middle,
  ...COURTYARD_SHARD_BANK.high,
  ...EXTRA_AMBIENT_SHARDS,
];

export function getCourtyardShardWords(courseCode: string): CourtyardShardWord[] {
  return COURTYARD_SHARD_BANK[toLevelCode(courseCode)];
}

/** 从词印池按当日未拾取词轮换选取，回庭院不再重复刷新已拾取词 */
export function selectCourtyardShards(
  courseCode: string,
  collectedWords: string[] = [],
  count = 6,
): CourtyardShardWord[] {
  const seenWords = new Set<string>();
  const pool: CourtyardShardWord[] = [];
  for (const item of [
    ...getCourtyardShardWords(courseCode),
    ...EXTRA_AMBIENT_SHARDS,
    ...ALL_COURTYARD_SHARD_WORDS,
  ]) {
    const key = item.word.trim().toLowerCase();
    if (!key || seenWords.has(key)) continue;
    seenWords.add(key);
    pool.push(item);
  }

  const collectedSet = new Set(
    collectedWords.map((w) => w.trim().toLowerCase()).filter(Boolean),
  );
  const uncollected = pool.filter((item) => !collectedSet.has(item.word.toLowerCase()));
  if (uncollected.length >= count) {
    return uncollected.slice(0, count);
  }
  const remainder = pool.filter((item) => collectedSet.has(item.word.toLowerCase()));
  return [...uncollected, ...remainder].slice(0, count);
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function buildQuietMeaningChoices(word: string, meaning: string): QuietMeaningChoice[] {
  const normWord = word.trim().toLowerCase();
  const matchedEntry = ALL_COURTYARD_SHARD_WORDS.find(
    (item) => item.word.toLowerCase() === normWord,
  );
  const correctItem: QuietMeaningChoice = {
    id: `choice_correct_${normWord || "word"}`,
    meaning,
    emoji: matchedEntry?.emoji ?? "✨",
    isCorrect: true,
  };

  const pool = ALL_COURTYARD_SHARD_WORDS.filter(
    (item) => item.word.toLowerCase() !== normWord && item.meaning !== meaning,
  );
  const seed = hashSeed(`${normWord}:${meaning}`);
  const orderedPool = [...pool].sort(
    (a, b) => ((hashSeed(a.word) ^ seed) >>> 0) - ((hashSeed(b.word) ^ seed) >>> 0),
  );

  const distractors: QuietMeaningChoice[] = [];
  const seenMeanings = new Set<string>([meaning]);
  for (const item of orderedPool) {
    if (seenMeanings.has(item.meaning)) continue;
    seenMeanings.add(item.meaning);
    distractors.push({
      id: `choice_wrong_${item.word.toLowerCase()}`,
      meaning: item.meaning,
      emoji: item.emoji,
      isCorrect: false,
    });
    if (distractors.length >= 3) break;
  }

  return [correctItem, ...distractors].sort(
    (a, b) => ((hashSeed(a.id) ^ seed) >>> 0) - ((hashSeed(b.id) ^ seed) >>> 0),
  );
}

export type CosmeticVisualConfig = {
  color: number; // Phaser hex color
  accent: number;
  label: string;
};

export const PHASER_COSMETIC_VISUALS: Record<string, CosmeticVisualConfig> = {
  // 头饰（绘制在狐狸两耳之间）
  head_straw_hat: { color: 0xfcd34d, accent: 0xef4444, label: "草帽" },
  head_beret: { color: 0x312e81, accent: 0xfde047, label: "贝雷帽" },
  head_wizard: { color: 0x6d28d9, accent: 0xfbbf24, label: "巫师帽" },
  head_bunny: { color: 0xfbcfe8, accent: 0xf472b6, label: "兔耳" },
  head_crown: { color: 0xfbbf24, accent: 0x38bdf8, label: "王冠" },

  // 光环粒子
  aura_campfire: { color: 0xfbbf24, accent: 0xf97316, label: "星火流光" },
  aura_sakura: { color: 0xf9a8d4, accent: 0xf472b6, label: "樱花飞舞" },
  aura_star_ring: { color: 0xfde047, accent: 0x38bdf8, label: "星轨法阵" },

  // 星杖/手持魔法弹道色
  hand_wood_wand: { color: 0xfde047, accent: 0xf59e0b, label: "星火弹道" },
  hand_magnifier: { color: 0x7dd3fc, accent: 0x0ea5e9, label: "青空光束" },
  hand_quill: { color: 0xfef08a, accent: 0xeab308, label: "金粉羽光" },
  hand_thunder_staff: { color: 0xa5b4fc, accent: 0x38bdf8, label: "雷电星弹" },

  // 颈饰挂坠微光
  neck_red_scarf: { color: 0xef4444, accent: 0xfca5a5, label: "暖红徽记" },
  neck_rainbow_scarf: { color: 0x38bdf8, accent: 0xf472b6, label: "彩虹光带" },
  neck_star_cape: { color: 0x4f46e5, accent: 0xfde047, label: "星夜披风" },
  neck_elf_cloak: { color: 0x34d399, accent: 0xa7f3d0, label: "翠风披肩" },
};

// 第一章主线剧情与任务领域数据
export type StoryStage = "act1_intro" | "act2_ambush" | "chapter1_done";
export type CutsceneId = "intro" | "bee_pre" | "nag_ambush" | "nag_pre" | "epilogue";
export type StorySpeaker = "fox" | "bee" | "nag" | "narrator";
export type CameraFocusTarget = "castle" | "fox" | "bee" | "nag";

export type StoryDialogueLine = {
  speaker: StorySpeaker;
  name: string;
  portrait?: string;
  text: string;
  enText: string;
  cameraFocus?: CameraFocusTarget;
  sfx?: string;
};

export type QuestObjective = {
  chapterLabel: string;
  title: string;
  hint: string;
  target?: "bee" | "nag" | null;
};

export type BackdropKind = "camp" | "battle";

/** 为 4 套分龄世界观返回独立的庭院/战斗底图贴图键 */
export function ageTierBackdropKey(ageTier: AgeTier, kind: BackdropKind): string {
  if (ageTier === "fairytale") {
    return kind === "camp" ? "bg_camp" : "bg_battle";
  }
  return `bg_${kind}_${ageTier}`;
}

export type AgeTierUiTheme = {
  mature: boolean;
  battleCardClass: string;
  hudBarClass: string;
  questPillClass: string;
  badgeLabel: string;
  actionVerb: string;
};

/** 分龄视觉主题微调：youth / global 减少过幼贴纸装饰，偏向剧情推理与特训营风格 */
export function getAgeTierUiTheme(ageTier: AgeTier): AgeTierUiTheme {
  if (ageTier === "youth") {
    return {
      mature: true,
      battleCardClass: "kid-card rounded-2xl ring-1 ring-slate-700/20",
      hudBarClass: "rounded-xl border border-slate-300/80 bg-[#FAF9F5]/95 text-[#1E293B]",
      questPillClass: "rounded-xl border border-slate-300/80 bg-[#FAF9F5]/94 text-[#1E293B]",
      badgeLabel: "CASE FILE · 悬案推理",
      actionVerb: "勘查 →",
    };
  }
  if (ageTier === "global") {
    return {
      mature: true,
      battleCardClass: "kid-card rounded-2xl ring-1 ring-sky-900/20",
      hudBarClass: "rounded-xl border border-sky-200/80 bg-[#F9FAFB]/95 text-[#0F172A]",
      questPillClass: "rounded-xl border border-sky-200/80 bg-[#F9FAFB]/94 text-[#0F172A]",
      badgeLabel: "GLOBAL BRIEF · 环球实战",
      actionVerb: "前往 →",
    };
  }
  return {
    mature: false,
    battleCardClass: "kid-card rounded-[28px]",
    hudBarClass: "rounded-2xl border border-[#F0DFC4] bg-[#FFFBF2]/92 text-[#2C221E]",
    questPillClass: "rounded-full border border-[#F0DFC4] bg-[#FFFBF2]/92 text-[#2C221E]",
    badgeLabel: ageTier === "fairytale" ? "启蒙童话" : "初中校园",
    actionVerb: "出发 →",
  };
}

export function getRebuttalRounds(
  stageKey: string,
  courseCode: string,
  petName: string,
  ageTier: AgeTier = "youth",
): RebuttalRound[] {
  return getRebuttalStageRounds(stageKey, courseCode, ageTier, petName);
}

export function resolveStoryStage(
  clearedNodeKeys: string[],
  ageTier: AgeTier = "fairytale",
): StoryStage {
  const set = new Set(clearedNodeKeys);
  const tierStages = getCampaignStagesForTier(ageTier);
  const bossStage = tierStages.find((s) => s.kind === "boss") ?? tierStages[tierStages.length - 1];
  const clearedInTier = tierStages.filter((s) => set.has(s.key)).length;
  if (bossStage && set.has(bossStage.key)) {
    return "chapter1_done";
  }
  if (clearedInTier > 0) {
    return "act2_ambush";
  }
  return "act1_intro";
}

export function getQuestObjective(
  stage: StoryStage,
  ageTier: AgeTier = "fairytale",
): QuestObjective {
  if (ageTier === "campus") {
    if (stage === "act1_intro") {
      return {
        chapterLabel: "校园循环 · 第 1 关",
        title: "逃离早八闹钟：赶往午夜钟楼",
        hint: "向右探索学园，找到拖延时钟蜂打破早八循环",
        target: "bee",
      };
    }
    if (stage === "act2_ambush") {
      return {
        chapterLabel: "校园循环 · 终章",
        title: "备战午夜考场：正面迎战毒舌监考官",
        hint: "向左前往考场门前，或点开大地图推进后续关卡",
        target: "nag",
      };
    }
    return {
      chapterLabel: "校园循环 · 已打破",
      title: "满分毕业 · 自由探索午夜学园",
      hint: "探索词印、换装或重温校园怪谈各关",
      target: null,
    };
  }

  if (ageTier === "youth") {
    if (stage === "act1_intro") {
      return {
        chapterLabel: "悬案推理 · 第 1 关",
        title: "勘查停摆现场：询问档案馆证人",
        hint: "向右前往东侧档案馆，找出监控断电的破绽",
        target: "bee",
      };
    }
    if (stage === "act2_ambush") {
      return {
        chapterLabel: "悬案推理 · 决审",
        title: "控辩交锋与终极裁决",
        hint: "前往星海法庭或通过大地图进入下一推理关卡",
        target: "nag",
      };
    }
    return {
      chapterLabel: "悬案推理 · 已告破",
      title: "真相大白 · 自由探索星海法庭",
      hint: "复习逻辑反驳案例或重温推理对决",
      target: null,
    };
  }

  if (ageTier === "global") {
    if (stage === "act1_intro") {
      return {
        chapterLabel: "环球实战 · 第 1 关",
        title: "国际枢纽报到：应对入境与改签",
        hint: "向右前往国际航站柜台，解决转机应急问题",
        target: "bee",
      };
    }
    if (stage === "act2_ambush") {
      return {
        chapterLabel: "环球实战 · 峰会",
        title: "研讨答辩与峰会终审对决",
        hint: "向左前往峰会主厅，或点大地图推进实战关卡",
        target: "nag",
      };
    }
    return {
      chapterLabel: "环球实战 · 已达成",
      title: "峰会满分收官 · 自由探索",
      hint: "复盘商业谈判案例或重温雅思议题交锋",
      target: null,
    };
  }

  if (stage === "act1_intro") {
    return {
      chapterLabel: "第一章 · 第 1 幕",
      title: "寻回第一页：安抚护蜜小嗡",
      hint: "向右探索庭院，走到花园路口找小嗡",
      target: "bee",
    };
  }
  if (stage === "act2_ambush") {
    return {
      chapterLabel: "第一章 · 第 2 幕",
      title: "击退拦路唠叨怪，夺回终页",
      hint: "向左穿过石桥，反击絮叨怪·阿糊",
      target: "nag",
    };
  }
  return {
    chapterLabel: "第一章 · 已通关",
    title: "星语书页已归位 · 自由探索",
    hint: "漫步庭院、给语灵换装，或重玩任意关卡",
    target: null,
  };
}

function normalizeCutsceneTier(ageMode: string): AgeTier {
  if (ageMode === "fairytale" || ageMode === "campus" || ageMode === "youth" || ageMode === "global") {
    return ageMode;
  }
  return "campus";
}

export function getChapter1Cutscene(
  id: CutsceneId,
  petName: string,
  ageMode = "campus",
  petSpecies = "fox",
): StoryDialogueLine[] {
  const tier = normalizeCutsceneTier(ageMode);
  const petPortrait = resolvePetArtImage(petSpecies);

  if (tier === "campus") {
    if (id === "intro") {
      return [
        {
          speaker: "narrator",
          name: AGE_TIER_META.campus.chapterTitle,
          text: "奇怪的铃声反复把整座学园拉回周一早八前夕——只有冲破四道校园时间关卡，才能结束这场循环！",
          enText: "A strange bell keeps pulling the entire campus back to Monday morning—clear four campus trials to break the time loop!",
          cameraFocus: "castle",
          sfx: "hint",
        },
        {
          speaker: "fox",
          name: petName,
          portrait: petPortrait,
          text: "又回到了周一清晨！快看东边教学楼，拖延时钟蜂正把早八倒计时锁在半空呢！",
          enText: "Back to Monday morning again! Look toward the east wing—the Clockwork Bee locked the countdown mid-air!",
          cameraFocus: "fox",
          sfx: "foxHappy",
        },
        {
          speaker: "bee",
          name: "拖延时钟蜂",
          portrait: "/game-art/v9/spirit-clock.svg",
          text: "嘀嗒！闹钟响过五轮还想靠运气溜进教室？先把早八抢救词全都接住再说！",
          enText: "Tick-tock! Think you can slip past five alarms on pure luck? Catch every morning-rush word first!",
          cameraFocus: "bee",
          sfx: "beeBuzz",
        },
        {
          speaker: "fox",
          name: petName,
          portrait: petPortrait,
          text: "别慌！往东走到时钟蜂面前，我们抢在打铃前一秒把早八单词全都点亮！",
          enText: "Stay sharp! Head east to the Clockwork Bee and light up every morning-rush phrase before the bell!",
          cameraFocus: "fox",
        },
      ];
    }
    if (id === "bee_pre") {
      return [
        {
          speaker: "bee",
          name: "拖延时钟蜂",
          portrait: "/game-art/v9/spirit-clock.svg",
          text: "嘀嗒！只剩最后一分钟打铃了，你的作业和书包都整理妥当了吗？",
          enText: "Tick-tock! One minute until the bell—did you actually pack your notes and survive the morning rush?",
          cameraFocus: "bee",
          sfx: "beeAnnoyed",
        },
        {
          speaker: "fox",
          name: petName,
          portrait: petPortrait,
          text: "早八封印交给我们来破！看我们一拍一个准，准时跨进教室门槛！",
          enText: "Leave this morning seal to us—watch us hit every beat and beat the bell!",
          cameraFocus: "fox",
          sfx: "foxCast",
        },
      ];
    }
    if (id === "nag_ambush") {
      return [
        {
          speaker: "bee",
          name: "拖延时钟蜂",
          portrait: "/game-art/v9/spirit-clock.svg",
          text: "嘀嗒停！算你准时过关，不过考场正门那位毒舌监考官已经拿着秒表等你了！",
          enText: "Time froze! Nice rush—but the Strict Proctor is already waiting at the exam hall gate with a stopwatch!",
          cameraFocus: "bee",
          sfx: "beeHappy",
        },
        {
          speaker: "nag",
          name: "毒舌监考官",
          portrait: "/game-art/v9/boss-teacher.svg",
          text: "动作磨蹭可拿不到高分！想走出这场月考循环，先接住我的考场连环发问！",
          enText: "Dawdling never earns top marks! Survive my rapid-fire exam barrage if you want to leave this loop!",
          cameraFocus: "nag",
          sfx: "nagLaunch",
        },
        {
          speaker: "fox",
          name: petName,
          portrait: petPortrait,
          text: "走廊潜行、谜语回廊和考场大地图都已解锁——准备迎战吧！",
          enText: "The Overworld Map is open! Let's tackle the hallway patrol, riddle corridor, and the final exam!",
          cameraFocus: "fox",
          sfx: "foxHappy",
        },
      ];
    }
    if (id === "nag_pre") {
      return [
        {
          speaker: "nag",
          name: "毒舌监考官",
          portrait: "/game-art/v9/boss-teacher.svg",
          text: "最后十分钟交卷倒计时！审题粗心、拼写走神，统统都会暴露出来！",
          enText: "Ten minutes on the exam clock! Any careless slip or misread rule will cost you dearly!",
          cameraFocus: "nag",
          sfx: "nagLaunch",
        },
        {
          speaker: "fox",
          name: petName,
          portrait: petPortrait,
          text: "草稿已列好，关键词全在掌握中——看我们零失误反击交卷！",
          enText: "Our draft is ready and every keyword is locked—watch us turn in a spotless exam!",
          cameraFocus: "fox",
          sfx: "foxCast",
        },
      ];
    }
    return [
      {
        speaker: "narrator",
        name: AGE_TIER_META.campus.chapterTitle,
        text: "月考秒表清零！午夜学园的时间循环应声碎裂，阳光重新洒满教室走廊。",
        enText: "The stopwatch resets to zero! The campus time loop shatters as sunlight floods the hallway.",
        cameraFocus: "castle",
        sfx: "victory",
      },
      {
        speaker: "fox",
        name: petName,
        portrait: petPortrait,
        text: "早八时间循环彻底打破啦！大地图上的所有校园关卡都可以随时重温挑战！",
        enText: "The campus time loop is broken! Feel free to revisit any hallway or exam challenge on the map!",
        cameraFocus: "fox",
        sfx: "foxHappy",
      },
    ];
  }

  if (tier === "youth") {
    if (id === "intro") {
      return [
        {
          speaker: "narrator",
          name: AGE_TIER_META.youth.chapterTitle,
          text: "正午十二点整，星海钟楼指针骤然停摆，档案馆内同时传出加密硬盘失踪的警报……",
          enText: "At exact noon, the Starlight Clocktower froze—moments later, an encrypted drive vanished from the sealed archive.",
          cameraFocus: "castle",
          sfx: "hint",
        },
        {
          speaker: "fox",
          name: petName,
          portrait: petPortrait,
          text: "东侧档案馆还保留着第一现场！我们先去核对目击证词与监控断电记录的矛盾。",
          enText: "The eastern archive is still sealed! Let's inspect the scene and check for contradictions in the testimony.",
          cameraFocus: "fox",
          sfx: "foxHappy",
        },
        {
          speaker: "bee",
          name: "档案室证人",
          portrait: "/game-art/v9/npc-witness.svg",
          text: "别白费力气了，昨晚是我亲自锁的门——有本事就找出我证词里的漏洞！",
          enText: "Save your breath—I locked up personally last night. Prove there's a flaw in my statement if you can!",
          cameraFocus: "bee",
          sfx: "beeBuzz",
        },
        {
          speaker: "fox",
          name: petName,
          portrait: petPortrait,
          text: "去东侧档案馆与证人对质，用严谨的推理词汇拆穿伪造的不在场证明！",
          enText: "Let's head east to the archive and dismantle that fabricated alibi with sharp deduction!",
          cameraFocus: "fox",
        },
      ];
    }
    if (id === "bee_pre") {
      return [
        {
          speaker: "bee",
          name: "档案室证人",
          portrait: "/game-art/v9/npc-witness.svg",
          text: "封锁线外止步！既然敢来勘查现场，先说出是谁在十一点动了手脚！",
          enText: "Stay behind the tape! If you claim to investigate, show me what actually happened at eleven!",
          cameraFocus: "bee",
          sfx: "beeAnnoyed",
        },
        {
          speaker: "fox",
          name: petName,
          portrait: petPortrait,
          text: "门禁日志和泥泞脚印不会说谎——现在就逐条还原现场真相！",
          enText: "Entry logs and footprints never lie—let's reconstruct the truth line by line!",
          cameraFocus: "fox",
          sfx: "foxCast",
        },
      ];
    }
    if (id === "nag_ambush") {
      return [
        {
          speaker: "bee",
          name: "档案室证人",
          portrait: "/game-art/v9/npc-witness.svg",
          text: "啧……那枚加密硬盘果然被你起获了。后续的暗码长廊和法庭辩论，你可未必应付得了！",
          enText: "Tch... you actually recovered the encrypted drive. Let's see how you survive the Cipher Gallery and tribunal!",
          cameraFocus: "bee",
          sfx: "beeHappy",
        },
        {
          speaker: "nag",
          name: "回声裁决者",
          portrait: "/game-art/v9/spirit-tribunal.svg",
          text: "星海法庭已开庭！通过暗码推演与控辩交锋后，本裁决者将在终审席检验你的逻辑！",
          enText: "The Starlight Tribunal is in session! Clear the Cipher Gallery and cross-examination, then face my final hearing!",
          cameraFocus: "nag",
          sfx: "nagLaunch",
        },
        {
          speaker: "fox",
          name: petName,
          portrait: petPortrait,
          text: "调查大地图已经展开！暗码推演、控辩逻辑反驳战与终审裁决全部就绪！",
          enText: "The investigation map is unlocked—Cipher Gallery, Rebuttal Duel, and the Final Tribunal await!",
          cameraFocus: "fox",
          sfx: "foxHappy",
        },
      ];
    }
    if (id === "nag_pre") {
      return [
        {
          speaker: "nag",
          name: "回声裁决者",
          portrait: "/game-art/v9/spirit-tribunal.svg",
          text: "秒表按下！庭审不容含糊臆断，立刻用精准的英文逻辑词弹回应质询！",
          enText: "Stopwatch running! No vague guesses on the stand—answer every challenge with crisp English precision!",
          cameraFocus: "nag",
          sfx: "nagLaunch",
        },
        {
          speaker: "fox",
          name: petName,
          portrait: petPortrait,
          text: "所有证据链已经闭合——看我们正面通过星海法庭终审！",
          enText: "Every link in our evidence chain is locked—let's win the final verdict!",
          cameraFocus: "fox",
          sfx: "foxCast",
        },
      ];
    }
    return [
      {
        speaker: "narrator",
        name: AGE_TIER_META.youth.chapterTitle,
        text: "星海法庭落槌定音！停摆钟楼重现轰鸣，悬案真凶与篡改记录全盘水落石出。",
        enText: "The gavel falls! As the Starlight Clocktower chimes again, every secret behind the conspiracy stands exposed.",
        cameraFocus: "castle",
        sfx: "victory",
      },
      {
        speaker: "fox",
        name: petName,
        portrait: petPortrait,
        text: "悬案圆满告破！你随时可以在推理手帐或大地图重温控辩反驳对决！",
        enText: "Case closed! Revisit the rebuttal duel or case files anytime from your map or codex!",
        cameraFocus: "fox",
        sfx: "foxHappy",
      },
    ];
  }

  if (tier === "global") {
    if (id === "intro") {
      return [
        {
          speaker: "narrator",
          name: AGE_TIER_META.global.chapterTitle,
          text: "跨国专题峰会倒计时开启——然而浓雾航班延误、行李遗失与开题答辩接踵而至，全英文实战正式开始！",
          enText: "Countdown to the international summit begins—fog delays, border checks, and high-stakes panels await!",
          cameraFocus: "castle",
          sfx: "hint",
        },
        {
          speaker: "fox",
          name: petName,
          portrait: petPortrait,
          text: "航站楼转机柜台就在东侧！我们先去解决海关申报与航班改签，准时赶赴峰会！",
          enText: "The transfer desk is just ahead! Let's sort out customs and rebooking smoothly so we make the summit.",
          cameraFocus: "fox",
          sfx: "foxHappy",
        },
        {
          speaker: "bee",
          name: "海关核验官",
          portrait: "/game-art/v9/npc-customs.svg",
          text: "请出示护照与完整行程单——国际枢纽讲究分秒必争，用得体准确的英文来交涉吧！",
          enText: "Passport and full itinerary, please—international transit demands clarity and precision!",
          cameraFocus: "bee",
          sfx: "beeBuzz",
        },
        {
          speaker: "fox",
          name: petName,
          portrait: petPortrait,
          text: "走，去柜台办理加急通关，随后直奔学术研讨会与跨国谈判圆桌！",
          enText: "Let's clear priority transit and head straight for the seminar hall and negotiation roundtable!",
          cameraFocus: "fox",
        },
      ];
    }
    if (id === "bee_pre") {
      return [
        {
          speaker: "bee",
          name: "海关核验官",
          portrait: "/game-art/v9/npc-customs.svg",
          text: "转机时间紧迫，你的行李追踪和免除改签费申请准备好了吗？",
          enText: "Tight layover ahead—are you ready to handle baggage tracking and fee-waiver negotiation?",
          cameraFocus: "bee",
          sfx: "beeAnnoyed",
        },
        {
          speaker: "fox",
          name: petName,
          portrait: petPortrait,
          text: "条理清晰、礼貌坚定——看我们无缝拿下优先登机凭证！",
          enText: "Calm, clear, and diplomatic—watch us secure that priority boarding pass!",
          cameraFocus: "fox",
          sfx: "foxCast",
        },
      ];
    }
    if (id === "nag_ambush") {
      return [
        {
          speaker: "bee",
          name: "海关核验官",
          portrait: "/game-art/v9/npc-customs.svg",
          text: "通关顺畅！接下来的海外研讨会质询与跨国圆桌谈判，才是真正的雅思硬仗。",
          enText: "Smooth transit! Next up are the academic seminar review and executive negotiation table.",
          cameraFocus: "bee",
          sfx: "beeHappy",
        },
        {
          speaker: "nag",
          name: "峰会首席评审",
          portrait: "/game-art/v9/boss-examiner.svg",
          text: "主厅终审席已就位！通过论文质询与商业反驳战后，用全球格局与精准词锋拿下全票通过！",
          enText: "The summit chair is waiting! Pass the seminar review and rebuttal table, then defend your global proposal!",
          cameraFocus: "nag",
          sfx: "nagLaunch",
        },
        {
          speaker: "fox",
          name: petName,
          portrait: petPortrait,
          text: "环球航线大地图已开启！去直面开题答辩、商业立场反驳战与峰会终审吧！",
          enText: "Your global mission map is open—take on the seminar, negotiation rebuttal, and final summit!",
          cameraFocus: "fox",
          sfx: "foxHappy",
        },
      ];
    }
    if (id === "nag_pre") {
      return [
        {
          speaker: "nag",
          name: "峰会首席评审",
          portrait: "/game-art/v9/boss-examiner.svg",
          text: "终审倒计时开启！政策可行性、气候承诺与多方共识，容不得半句空话！",
          enText: "Final review clock ticking! Feasibility, climate pledges, and consensus demand razor-sharp vocabulary!",
          cameraFocus: "nag",
          sfx: "nagLaunch",
        },
        {
          speaker: "fox",
          name: petName,
          portrait: petPortrait,
          text: "实证数据与国际视野都已就位——拿下终审全票赞成！",
          enText: "Data and global vision are locked—let's win unanimous approval!",
          cameraFocus: "fox",
          sfx: "foxCast",
        },
      ];
    }
    return [
      {
        speaker: "narrator",
        name: AGE_TIER_META.global.chapterTitle,
        text: "掌声响彻跨国峰会主厅！你的提案获得全体代表一致赞成，环球英语实战任务圆满收官。",
        enText: "Applause fills the summit hall! Your proposal passes unanimously, capping off a flawless global mission.",
        cameraFocus: "castle",
        sfx: "victory",
      },
      {
        speaker: "fox",
        name: petName,
        portrait: petPortrait,
        text: "从机场到圆桌全程稳控！随时可以在航线图或图鉴里复盘所有实战表达！",
        enText: "Flawless from terminal to roundtable! Revisit any negotiation or seminar briefing anytime!",
        cameraFocus: "fox",
        sfx: "foxHappy",
      },
    ];
  }

  // fairytale（启蒙童话线）
  const isFairytale = tier === "fairytale";

  if (id === "intro") {
    return [
      {
        speaker: "narrator",
        name: "星语编年史",
        text: isFairytale
          ? "夜风散去，两页发光的《星语编年史》飘落在了月亮庭院的东西两侧……"
          : "一阵邪风散去，原本属于月亮钟楼的两页《星语编年史》，正一东一西散落在庭院里！",
        enText: isFairytale
          ? "As the night breeze fades, two glowing pages of the Starlight Chronicle rest across the eastern and western courtyard."
          : "As the gust fades, two lost pages of the Starlight Chronicle are scattered across the eastern and western courtyard!",
        cameraFocus: "castle",
        sfx: "hint",
      },
      {
        speaker: "fox",
        name: petName,
        portrait: petPortrait,
        text: isFairytale
          ? "快看东边花坛！第一页书掉在草丛边发着金光呢，我们快过去寻回它吧！"
          : "快看东边花坛！那道金光一定就是第一页《星语编年史》，我们赶紧过去找回来！",
        enText: isFairytale
          ? "Look at the eastern flowerbed! The first glowing page landed by the grass—let's go bring it back!"
          : "Look over at the eastern flowerbed! That golden glow must be page one of the Starlight Chronicle—let's go find it!",
        cameraFocus: "fox",
        sfx: "foxHappy",
      },
      {
        speaker: "bee",
        name: "护蜜小嗡",
        portrait: "/game-art/monster-hastewasp.png",
        text: "嗡！谁在靠近我的蜂蜜罐？刚刚飘进花坛里的闪亮金页，我可正替大伙看着呢！",
        enText: "Bzz! Who's creeping near my honey jar? I'm guarding this shiny golden leaf that just drifted into my flowerbed!",
        cameraFocus: "bee",
        sfx: "beeBuzz",
      },
      {
        speaker: "fox",
        name: petName,
        portrait: petPortrait,
        text: isFairytale
          ? "哈哈，小蜜蜂好像把它当成树叶护起来啦！向右走到花坛边，跟它好好解释清楚吧！"
          : "小嗡好像误以为我们要抢它的蜂蜜罐了！顺着石板路往东走，当面和它把书页的事说清楚！",
        enText: isFairytale
          ? "Haha, the little bee thinks it's a treasure leaf! Walk east to the flowerbed and let's explain gently!"
          : "The little bee thinks we're after its honey! Walk east along the stone path and clear up the misunderstanding face to face!",
        cameraFocus: "fox",
      },
    ];
  }

  if (id === "bee_pre") {
    return [
      {
        speaker: "bee",
        name: "护蜜小嗡",
        portrait: "/game-art/monster-hastewasp.png",
        text: "嗡！站住！你这只小语灵别想靠近我的蜂蜜罐，还有我刚捡到的发光金页！",
        enText: "Bzz! Halt! Don't come any closer to my honey jar—or this shiny golden leaf I just found!",
        cameraFocus: "bee",
        sfx: "beeAnnoyed",
      },
      {
        speaker: "fox",
        name: petName,
        portrait: petPortrait,
        text: isFairytale
          ? "别误会呀小嗡！我们不是来抢蜂蜜的，那是从钟楼《星语编年史》里被风吹落的书页。"
          : "别误会呀护蜜队长！我们绝不动你的蜂蜜罐，只是来寻回从月亮钟楼吹落的《星语编年史》。",
        enText: isFairytale
          ? "Don't get us wrong, little bee! We aren't here for honey—that is a lost page from the Clocktower's Starlight Chronicle."
          : "Easy there, Captain! We have zero interest in your honey—we only came to reclaim that page of the Starlight Chronicle.",
        cameraFocus: "fox",
      },
      {
        speaker: "bee",
        name: "护蜜小嗡",
        portrait: "/game-art/monster-hastewasp.png",
        text: "哼，凭什么信你？上面的英文都被夜风吹糊了——真要是你的书，就当面把残缺的星语点亮给我看！",
        enText: "Hmph, why should I believe you? The English lines are smudged by the wind—if it's really your book, light the missing words back up right here!",
        cameraFocus: "bee",
        sfx: "beeBuzz",
      },
      {
        speaker: "fox",
        name: petName,
        portrait: petPortrait,
        text: isFairytale
          ? "一言为定！看我们一句句把星语补全，证明给你看，顺便交个朋友！"
          : "一言为定！等我把每一行英文星语重新点亮，你就知道我没骗你啦！",
        enText: isFairytale
          ? "Deal! Watch us mend every starlight line to prove it—and become friends along the way!"
          : "Deal! Once we light up every missing English word, you'll see we mean business!",
        cameraFocus: "fox",
        sfx: "foxCast",
      },
    ];
  }

  if (id === "nag_ambush") {
    return [
      {
        speaker: "bee",
        name: "护蜜小嗡",
        portrait: "/game-art/monster-hastewasp.png",
        text: "嗡~ 书页真的重新发光了！刚才错怪你们啦，第一页还给你，我们以后就是好朋友！",
        enText: "Bzz~ The page really lit up again! Sorry I doubted you—here is page one back, my new friend!",
        cameraFocus: "bee",
        sfx: "beeHappy",
      },
      {
        speaker: "nag",
        name: "絮叨怪·阿糊",
        portrait: "/game-art/monster-confusling.png",
        text: isFairytale
          ? "嘿嘿，别高兴太早！西边石桥上还有一页被我阿糊捡到了——想拿回去，先顶住我的碎碎念魔音吧！"
          : "哼哼，别庆祝太早！西边石桥上最后一页正捏在我阿糊手里——想拿回去，先接住我的连环催眠唠叨！",
        enText: isFairytale
          ? "Hehe, don't celebrate yet! I picked up the last page by the western stone bridge—survive my sleepy chatter if you want it!"
          : "Heh heh, not so fast! The last page is right here in my hands at the western bridge—catch my nonstop chatter barrage!",
        cameraFocus: "nag",
        sfx: "nagLaunch",
      },
      {
        speaker: "bee",
        name: "护蜜小嗡",
        portrait: "/game-art/monster-hastewasp.png",
        text: "嗡！小心阿糊的唠叨弹幕！听清它念叨的意思，用对应的英文词打回去，就能把它的魔音弹飞！",
        enText: "Bzz! Watch out for Nagster's chatter bubbles! Spot what it's nagging about and fire the matching English word back!",
        cameraFocus: "bee",
      },
      {
        speaker: "fox",
        name: petName,
        portrait: petPortrait,
        text: "谢谢提醒，小嗡！我们这就去西边石桥，把最后一页夺回来！",
        enText: "Thanks for the tip, Bee! Let's head over to the western stone bridge and take back the final page!",
        cameraFocus: "fox",
        sfx: "foxHappy",
      },
    ];
  }

  if (id === "nag_pre") {
    return [
      {
        speaker: "nag",
        name: "絮叨怪·阿糊",
        portrait: "/game-art/monster-confusling.png",
        text: "哎哟，真敢走上石桥呀？我的连环碎碎念可不会手下留情，看你顶不顶得住！",
        enText: "Oh my, brave enough to step onto my stone bridge? My chatter storm shows no mercy—let's see you block it!",
        cameraFocus: "nag",
        sfx: "nagLaunch",
      },
      {
        speaker: "fox",
        name: petName,
        portrait: petPortrait,
        text: "少得意啦阿糊！不管你念叨什么，我们都能用精准的英文星光全数弹回去——把书页交出来！",
        enText: "Don't get cocky, Nagster! Whatever you mutter, we'll bounce it right back with starlight words—hand over the page!",
        cameraFocus: "fox",
        sfx: "foxCast",
      },
    ];
  }

  // epilogue
  return [
    {
      speaker: "narrator",
      name: "星语编年史",
      text: "两页《星语编年史》化作流光飞回月亮钟楼，庭院的星辉再次亮彻夜空！",
      enText: "Both pages of the Starlight Chronicle soared back to the Moon Clocktower, lighting up the courtyard sky once more!",
      cameraFocus: "castle",
      sfx: "victory",
    },
    {
      speaker: "bee",
      name: "护蜜小嗡",
      portrait: "/game-art/monster-hastewasp.png",
      text: "嗡嗡~ 你们的星语魔法太厉害啦！我也加入你的语灵图鉴，以后随时陪你一起冒险！",
      enText: "Bzz~ Your starlight magic was amazing! I've joined your Lexipet Codex—count me in for future adventures!",
      cameraFocus: "bee",
      sfx: "beeHappy",
    },
    {
      speaker: "fox",
      name: petName,
      portrait: petPortrait,
      text: "第一章圆满落幕！星语世界的大地图已经开启，接下来一起探索更多奇境吧！",
      enText: "Chapter One is complete! The Starlight World Overworld is now open—let's explore new realms together!",
      cameraFocus: "fox",
      sfx: "foxHappy",
    },
  ];
}

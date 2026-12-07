// 纯领域层：语灵目录、4 槽位通用纸娃娃装扮、金币直购与盲盒（含保底与重复折返）

export type PetSpeciesKey =
  | "fox"
  | "dragon"
  | "cat"
  | "owl"
  | "unicorn"
  | "celestial"
  | "bee_spirit"
  | "nag_spirit"
  | "firefly_spirit"
  | "clock_spirit"
  | "cipher_spirit"
  | "riddle_spirit"
  | "tribunal_spirit"
  | "hallway_cat_spirit"
  | "proctor_spirit"
  | "witness_spirit"
  | "advocate_spirit"
  | "airport_spirit"
  | "seminar_spirit"
  | "diplomat_spirit"
  | "summit_spirit";

export type PetSpeciesDef = {
  key: PetSpeciesKey;
  name: string;
  emoji: string;
  tier: "starter" | "vip" | "captured";
  trait: string;
  desc: string;
  unlockCoins: number; // starter 未选中另外两只时可用金币解锁；vip/captured 为 0
  accent: string;
  captureStageKey?: string;
  captureHint?: string;
  artImage?: string;
};

export const PET_CATALOG: PetSpeciesDef[] = [
  {
    key: "fox",
    name: "炽尾灵狐",
    emoji: "🦊",
    tier: "starter",
    trait: "灵巧洞察",
    desc: "好奇心爆棚的森林小狐，最擅长在迷雾里发现线索。",
    unlockCoins: 180,
    accent: "from-amber-400/25 to-orange-500/20 ring-amber-300/40",
    artImage: "/game-art/v9/pet-fox.png",
  },
  {
    key: "dragon",
    name: "星鳞萌龙",
    emoji: "🐲",
    tier: "starter",
    trait: "炽焰守护",
    desc: "浑身闪着星屑的小翼龙，遇到强敌从不退缩。",
    unlockCoins: 180,
    accent: "from-emerald-400/25 to-teal-500/20 ring-emerald-300/40",
    artImage: "/game-art/v9/pet-dragon.png",
  },
  {
    key: "cat",
    name: "雾影星猫",
    emoji: "🐱",
    tier: "starter",
    trait: "夜行敏捷",
    desc: "耳朵能听见最轻微回声的星夜小猫，最爱抢答。",
    unlockCoins: 180,
    accent: "from-violet-400/25 to-indigo-500/20 ring-violet-300/40",
    artImage: "/game-art/v9/pet-cat.svg",
  },
  {
    key: "owl",
    name: "齿轮猫头鹰",
    emoji: "🦉",
    tier: "vip",
    trait: "学识之瞳",
    desc: "来自钟楼工坊的发条智者，戴着黄铜单片镜。",
    unlockCoins: 0,
    accent: "from-sky-400/25 to-cyan-500/20 ring-sky-300/40",
    artImage: "/game-art/v9/pet-owl.png",
  },
  {
    key: "unicorn",
    name: "云朵独角兽",
    emoji: "🦄",
    tier: "vip",
    trait: "虹光治愈",
    desc: "踏着彩虹云气而来，每一步都洒下星星。",
    unlockCoins: 0,
    accent: "from-pink-400/25 to-fuchsia-500/20 ring-pink-300/40",
    artImage: "/game-art/v9/pet-unicorn.png",
  },
  {
    key: "celestial",
    name: "星界圣龙",
    emoji: "🐉",
    tier: "vip",
    trait: "星辉共鸣",
    desc: "传说中守护语灵水晶的苍穹幼龙。",
    unlockCoins: 0,
    accent: "from-amber-300/30 to-rose-500/20 ring-amber-200/50",
    artImage: "/game-art/v9/pet-celestial.svg",
  },
  // 7 只可通过击败战役敌人收编的羁绊语灵
  {
    key: "bee_spirit",
    name: "护蜜蜂灵",
    emoji: "🐝",
    tier: "captured",
    trait: "蜜罐洞察",
    desc: "被星光词句安抚后成为伙伴的森林护蜜队长，擅长识破伪装干扰词。",
    unlockCoins: 0,
    accent: "from-yellow-400/25 to-amber-500/20 ring-yellow-300/45",
    captureStageKey: "ch1_bee_meadow",
    captureHint: "击败「林间初遇护蜜小嗡」即可收编",
    artImage: "/game-art/monster-hastewasp.png",
  },
  {
    key: "nag_spirit",
    name: "絮叨咕噜灵",
    emoji: "👾",
    tier: "captured",
    trait: "碎念护盾",
    desc: "改过自新的石桥唠叨守卫，能用厚实话术为你挡下一次失误重击。",
    unlockCoins: 0,
    accent: "from-rose-400/25 to-purple-500/20 ring-rose-300/45",
    captureStageKey: "ch1_nag_bridge",
    captureHint: "击败「石桥反击絮叨怪」即可收编",
    artImage: "/game-art/monster-confusling.png",
  },
  {
    key: "firefly_spirit",
    name: "萤火灯灵",
    emoji: "✨",
    tier: "captured",
    trait: "暖光缓速",
    desc: "守望萤火糖果桥的温暖光灵，微光能让对手放慢冲锋脚步。",
    unlockCoins: 0,
    accent: "from-emerald-400/25 to-lime-500/20 ring-emerald-300/45",
    captureStageKey: "ch1_ft_firefly",
    captureHint: "通关启蒙专属「萤火糖果桥」即可收编",
    artImage: "/game-art/v9/spirit-firefly.svg",
  },
  {
    key: "clock_spirit",
    name: "钟楼时灵",
    emoji: "⏰",
    tier: "captured",
    trait: "时停掌控",
    desc: "执掌午夜钟楼齿轮的滴答时灵，能大幅延缓敌方蓄力条。",
    unlockCoins: 0,
    accent: "from-sky-400/25 to-indigo-500/20 ring-sky-300/45",
    captureStageKey: "ch1_cp_clocktower",
    captureHint: "通关少年专属「午夜作业钟楼」即可收编",
    artImage: "/game-art/v9/spirit-clock.svg",
  },
  {
    key: "cipher_spirit",
    name: "暗码探灵",
    emoji: "🔎",
    tier: "captured",
    trait: "破译之瞳",
    desc: "熟读钟楼暗号与逻辑推演的智囊语灵，提供充裕的洞察机会。",
    unlockCoins: 0,
    accent: "from-cyan-400/25 to-blue-500/20 ring-cyan-300/45",
    captureStageKey: "ch1_yt_cipher",
    captureHint: "通关青春专属「钟楼暗码推演」即可收编",
    artImage: "/game-art/v9/spirit-cipher.svg",
  },
  {
    key: "riddle_spirit",
    name: "谜语守灵",
    emoji: "🗝️",
    tier: "captured",
    trait: "谜题反制",
    desc: "守候钟楼回廊的谜语学者，自带守护星盾并擅长破除困惑。",
    unlockCoins: 0,
    accent: "from-violet-400/25 to-fuchsia-500/20 ring-violet-300/45",
    captureStageKey: "ch2_cp_riddle",
    captureHint: "通关高阶专属「钟楼谜语回廊」即可收编",
    artImage: "/game-art/v9/spirit-riddle.svg",
  },
  {
    key: "tribunal_spirit",
    name: "星海裁决灵",
    emoji: "⚖️",
    tier: "captured",
    trait: "星海威压",
    desc: "认可你论辩实力的星海礼堂考官，兼顾开局护盾与威压缓速。",
    unlockCoins: 0,
    accent: "from-amber-400/30 to-rose-500/25 ring-amber-300/50",
    captureStageKey: "ch2_yt_tribunal",
    captureHint: "击败高中终战「星海礼堂裁决战」即可收编",
    artImage: "/game-art/v9/spirit-tribunal.svg",
  },
  {
    key: "hallway_cat_spirit",
    name: "巡夜橘猫灵",
    emoji: "🐈",
    tier: "captured",
    trait: "潜行洞察",
    desc: "曾把守宵禁走廊的值班橘猫，收编后能在战前敏锐看破一道干扰词。",
    unlockCoins: 0,
    accent: "from-orange-400/25 to-amber-500/20 ring-orange-300/45",
    captureStageKey: "ch1_cp_hallway",
    captureHint: "通关初中主线「走廊宵禁潜行」即可收编",
    artImage: "/game-art/v9/boss-cat.svg",
  },
  {
    key: "proctor_spirit",
    name: "严师书灵",
    emoji: "📝",
    tier: "captured",
    trait: "考场守护",
    desc: "认准真才实学的毒舌监考官化形，开局送出一道稳固护盾。",
    unlockCoins: 0,
    accent: "from-blue-400/25 to-indigo-500/20 ring-blue-300/45",
    captureStageKey: "ch2_cp_proctor",
    captureHint: "击败初中终战「毒舌监考官」即可收编",
    artImage: "/game-art/v9/boss-teacher.svg",
  },
  {
    key: "witness_spirit",
    name: "档案见证灵",
    emoji: "📂",
    tier: "captured",
    trait: "双倍洞察",
    desc: "掌握档案馆全套原始记录的见证者，额外提供 2 次洞察线索。",
    unlockCoins: 0,
    accent: "from-teal-400/25 to-cyan-500/20 ring-teal-300/45",
    captureStageKey: "ch1_yt_crime_scene",
    captureHint: "通关高中主线「停摆现场勘查」即可收编",
    artImage: "/game-art/v9/boss-principal.svg",
  },
  {
    key: "advocate_spirit",
    name: "控辩律灵",
    emoji: "⚖️",
    tier: "captured",
    trait: "辩护盾徽",
    desc: "历经法庭控辩交锋的推理搭档，开局自带 1 层护盾与额外洞察。",
    unlockCoins: 0,
    accent: "from-indigo-400/25 to-violet-500/20 ring-indigo-300/45",
    captureStageKey: "ch2_yt_rebuttal",
    captureHint: "通关高中专属「控辩交锋·证词破局」即可收编",
    artImage: "/game-art/v9/boss-examiner.svg",
  },
  {
    key: "airport_spirit",
    name: "航站领航灵",
    emoji: "✈️",
    tier: "captured",
    trait: "从容航行",
    desc: "熟悉国际转机与海关条款的领航向导，能令敌方蓄力减速 15%。",
    unlockCoins: 0,
    accent: "from-sky-400/25 to-cyan-500/20 ring-sky-300/45",
    captureStageKey: "ch1_gl_airport",
    captureHint: "通关环球主线「国际枢纽·行程应急」即可收编",
    artImage: "/game-art/v9/pet-owl.png",
  },
  {
    key: "seminar_spirit",
    name: "学研智灵",
    emoji: "🎓",
    tier: "captured",
    trait: "实证之瞳",
    desc: "严谨的海外研讨会评审化身，额外提供 2 次语境洞察。",
    unlockCoins: 0,
    accent: "from-emerald-400/25 to-teal-500/20 ring-emerald-300/45",
    captureStageKey: "ch1_gl_seminar",
    captureHint: "通关环球主线「海外研讨·开题质询」即可收编",
    artImage: "/game-art/v9/boss-principal.svg",
  },
  {
    key: "diplomat_spirit",
    name: "圆桌外交灵",
    emoji: "🤝",
    tier: "captured",
    trait: "稳健谈判",
    desc: "跨国圆桌上的冷静谈判专家，兼顾开局护盾与额外洞察。",
    unlockCoins: 0,
    accent: "from-amber-400/25 to-orange-500/20 ring-amber-300/45",
    captureStageKey: "ch2_gl_negotiation",
    captureHint: "通关环球专属「跨国圆桌·商业反驳战」即可收编",
    artImage: "/game-art/v9/boss-teacher.svg",
  },
  {
    key: "summit_spirit",
    name: "峰会首席灵",
    emoji: "🌐",
    tier: "captured",
    trait: "国际视野",
    desc: "来自跨国峰会终审台的传奇伙伴，兼顾护盾与压迫减速。",
    unlockCoins: 0,
    accent: "from-cyan-400/30 to-indigo-500/25 ring-cyan-300/50",
    captureStageKey: "ch2_gl_summit",
    captureHint: "击败环球终战「峰会首席评审」即可收编",
    artImage: "/game-art/v9/boss-examiner.svg",
  },
];

export const STARTER_SPECIES_KEYS: PetSpeciesKey[] = ["fox", "dragon", "cat"];

export function petSpeciesDef(species: string): PetSpeciesDef {
  return PET_CATALOG.find((p) => p.key === species) ?? PET_CATALOG[0];
}

const DEFAULT_PET_ART_IMAGE = "/game-art/v9/pet-fox.png";

/** 以 PET_CATALOG 为单一数据源解析物种立绘路径 */
export function resolvePetArtImage(species: string): string {
  const matched = PET_CATALOG.find((p) => p.key === species);
  return matched?.artImage || PET_CATALOG[0]?.artImage || DEFAULT_PET_ART_IMAGE;
}

const HEAD_ANCHOR_OFFSET_Y: Partial<Record<PetSpeciesKey, number>> = {
  witness_spirit: 3,
  seminar_spirit: 3,
  advocate_spirit: 3,
  summit_spirit: 3,
  hallway_cat_spirit: 3,
  airport_spirit: 1,
};

/** 校准不同物种立绘在 SVG 100x100 坐标系下的头饰垂直挂点偏移 */
export function getPetHeadAnchorOffsetY(species: string): number {
  return HEAD_ANCHOR_OFFSET_Y[species as PetSpeciesKey] ?? 0;
}

export function capturedSpiritForStage(stageKey: string): PetSpeciesDef | undefined {
  return PET_CATALOG.find((p) => p.tier === "captured" && p.captureStageKey === stageKey);
}

export type CosmeticSlot = "head" | "neck" | "hand" | "aura";
export type CosmeticRarity = "common" | "rare" | "epic";

export type CosmeticDef = {
  key: string;
  slot: CosmeticSlot;
  name: string;
  desc: string;
  rarity: CosmeticRarity;
  price: number; // 0 表示新手自带或仅限盲盒；>0 表示可金币直购
  source: "starter" | "shop" | "blindbox";
  icon: string;
};

export type EquippedCosmetics = Partial<Record<CosmeticSlot, string | null>>;

export const COSMETIC_SLOTS: { key: CosmeticSlot; label: string }[] = [
  { key: "head", label: "头饰" },
  { key: "neck", label: "颈饰/披风" },
  { key: "hand", label: "手持" },
  { key: "aura", label: "光环" },
];

export const STARTER_COSMETIC_KEYS = [
  "head_straw_hat",
  "neck_red_scarf",
  "hand_wood_wand",
  "aura_campfire",
] as const;

export const DEFAULT_EQUIPPED_COSMETICS: EquippedCosmetics = {
  head: null,
  neck: null,
  hand: "hand_wood_wand",
  aura: "aura_campfire",
};

export const COSMETICS: CosmeticDef[] = [
  // 4 件免费新手装
  { key: "head_straw_hat", slot: "head", name: "冒险草帽", desc: "出发旅行的经典草帽，遮阳又透气。", rarity: "common", price: 0, source: "starter", icon: "👒" },
  { key: "neck_red_scarf", slot: "neck", name: "暖红领巾", desc: "冒险团的入门小红巾。", rarity: "common", price: 0, source: "starter", icon: "🧣" },
  { key: "hand_wood_wand", slot: "hand", name: "橡木小杖", desc: "会冒出微弱星火的新手木杖。", rarity: "common", price: 0, source: "starter", icon: "🪄" },
  { key: "aura_campfire", slot: "aura", name: "篝火微光", desc: "温暖又安心的营地星火。", rarity: "common", price: 0, source: "starter", icon: "🔥" },

  // 6 件常规直购 + 盲盒可出单品
  { key: "head_beret", slot: "head", name: "学园贝雷帽", desc: "午夜学园的学院派小帽。", rarity: "common", price: 40, source: "shop", icon: "🎓" },
  { key: "head_wizard", slot: "head", name: "巫师尖顶帽", desc: "缀着银色星星的神秘尖顶帽。", rarity: "common", price: 90, source: "shop", icon: "🧙" },
  { key: "neck_rainbow_scarf", slot: "neck", name: "彩虹围巾", desc: "用七彩云絮织成的长围巾。", rarity: "common", price: 50, source: "shop", icon: "🌈" },
  { key: "neck_star_cape", slot: "neck", name: "星空斗篷", desc: "夜空般深邃的披风，会闪出微星。", rarity: "common", price: 90, source: "shop", icon: "🧥" },
  { key: "hand_magnifier", slot: "hand", name: "侦探放大镜", desc: "任何拼写破绽都逃不过它。", rarity: "common", price: 50, source: "shop", icon: "🔍" },
  { key: "hand_quill", slot: "hand", name: "黄金羽笔", desc: "写下咒语时自带金粉。", rarity: "common", price: 60, source: "shop", icon: "🪶" },

  // 6 件稀有 / 隐藏盲盒焦点装扮
  { key: "head_bunny", slot: "head", name: "兔耳发箍", desc: "毛茸茸的灵动长耳朵。", rarity: "rare", price: 110, source: "blindbox", icon: "🐰" },
  { key: "neck_elf_cloak", slot: "neck", name: "精灵披肩", desc: "风之森编织的翠绿轻纱披肩。", rarity: "rare", price: 120, source: "blindbox", icon: "🍃" },
  { key: "aura_sakura", slot: "aura", name: "樱花飘落", desc: "粉色花瓣在语灵身边缓缓飞舞。", rarity: "rare", price: 120, source: "blindbox", icon: "🌸" },
  { key: "head_crown", slot: "head", name: "星辰王冠", desc: "仅在盲盒深处闪耀的王者之冠。", rarity: "epic", price: 260, source: "blindbox", icon: "👑" },
  { key: "hand_thunder_staff", slot: "hand", name: "雷电法杖", desc: "封印着风暴闪电的炫酷长杖。", rarity: "epic", price: 240, source: "blindbox", icon: "⚡" },
  { key: "aura_star_ring", slot: "aura", name: "星轨法阵", desc: "旋转的金色星象魔法阵。", rarity: "epic", price: 280, source: "blindbox", icon: "✨" },
];

export function cosmeticByKey(key: string): CosmeticDef | undefined {
  return COSMETICS.find((c) => c.key === key);
}

export type BlindBoxPoolKey = "adventure" | "starlight";

export type BlindBoxPoolDef = {
  key: BlindBoxPoolKey;
  name: string;
  desc: string;
  cost: number;
  pityThreshold: number;
  duplicateRefund: number;
  items: string[];
};

export const BLIND_BOX_POOLS: Record<BlindBoxPoolKey, BlindBoxPoolDef> = {
  adventure: {
    key: "adventure",
    name: "奇遇盲盒",
    desc: "含学园风与冒险装备，集齐轻松、重复折返 25 金币。",
    cost: 60,
    pityThreshold: 5,
    duplicateRefund: 25,
    items: [
      "head_beret",
      "head_wizard",
      "neck_rainbow_scarf",
      "hand_magnifier",
      "hand_quill",
      "head_bunny",
      "neck_elf_cloak",
      "aura_sakura",
    ],
  },
  starlight: {
    key: "starlight",
    name: "星辰秘境盲盒",
    desc: "高概率出稀有光环与隐藏王冠，重复折返 45 金币。",
    cost: 100,
    pityThreshold: 5,
    duplicateRefund: 45,
    items: [
      "head_wizard",
      "neck_star_cape",
      "hand_quill",
      "head_bunny",
      "neck_elf_cloak",
      "aura_sakura",
      "head_crown",
      "hand_thunder_staff",
      "aura_star_ring",
    ],
  },
};

const RARITY_WEIGHT: Record<CosmeticRarity, number> = {
  common: 60,
  rare: 30,
  epic: 12,
};

export type BlindBoxRollResult = {
  item: CosmeticDef;
  isDuplicate: boolean;
  refundCoins: number;
  pityTriggered: boolean;
  nextPityCount: number;
};

/** 服务端权威盲盒抽取纯函数：5 抽小保底 + 重复自动折返金币 */
export function rollBlindBox(params: {
  poolKey: BlindBoxPoolKey;
  ownedKeys: string[];
  pityCount: number;
  rng?: () => number;
}): BlindBoxRollResult {
  const pool = BLIND_BOX_POOLS[params.poolKey];
  const rng = params.rng ?? Math.random;
  const owned = new Set(params.ownedKeys);
  const candidates = pool.items
    .map((k) => cosmeticByKey(k))
    .filter((c): c is CosmeticDef => Boolean(c));

  const willTriggerPity = params.pityCount + 1 >= pool.pityThreshold;
  let picked: CosmeticDef;
  let pityTriggered = false;

  if (willTriggerPity) {
    const unownedHigh = candidates.filter((c) => !owned.has(c.key) && (c.rarity === "rare" || c.rarity === "epic"));
    const unownedAny = candidates.filter((c) => !owned.has(c.key));
    const highPool = candidates.filter((c) => c.rarity === "rare" || c.rarity === "epic");
    const targetPool = unownedHigh.length > 0 ? unownedHigh : unownedAny.length > 0 ? unownedAny : highPool;
    const idx = Math.min(targetPool.length - 1, Math.floor(rng() * targetPool.length));
    picked = targetPool[Math.max(0, idx)];
    pityTriggered = true;
  } else {
    const totalWeight = candidates.reduce((sum, c) => sum + RARITY_WEIGHT[c.rarity], 0);
    let roll = rng() * totalWeight;
    picked = candidates[candidates.length - 1];
    for (const c of candidates) {
      roll -= RARITY_WEIGHT[c.rarity];
      if (roll <= 0) {
        picked = c;
        break;
      }
    }
  }

  const isDuplicate = owned.has(picked.key);
  const refundCoins = isDuplicate ? pool.duplicateRefund : 0;
  const isNewHigh = !isDuplicate && (picked.rarity === "rare" || picked.rarity === "epic");
  const nextPityCount = pityTriggered || isNewHigh ? 0 : params.pityCount + 1;

  return {
    item: picked,
    isDuplicate,
    refundCoins,
    pityTriggered,
    nextPityCount,
  };
}

export const COURSE_UNLOCK_COST = 120;

export function parseUnlockedSpecies(raw: unknown, fallback = "fox"): PetSpeciesKey[] {
  const valid = new Set<string>(PET_CATALOG.map((p) => p.key));
  const list = Array.isArray(raw) ? raw.filter((s): s is PetSpeciesKey => typeof s === "string" && valid.has(s)) : [];
  if (list.length === 0) {
    return [valid.has(fallback) ? (fallback as PetSpeciesKey) : "fox"];
  }
  return Array.from(new Set(list));
}

export function parseEquippedCosmetics(raw: unknown): EquippedCosmetics {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_EQUIPPED_COSMETICS };
  }
  const obj = raw as Record<string, unknown>;
  const out: EquippedCosmetics = {};
  for (const { key: slot } of COSMETIC_SLOTS) {
    const val = obj[slot];
    if (typeof val === "string" && cosmeticByKey(val)?.slot === slot) {
      out[slot] = val;
    } else if (val === null) {
      out[slot] = null;
    }
  }
  return out;
}

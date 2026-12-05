// 纯领域层：语灵目录、4 槽位通用纸娃娃装扮、金币直购与盲盒（含保底与重复折返）

export type PetSpeciesKey = "fox" | "dragon" | "cat" | "owl" | "unicorn" | "celestial";

export type PetSpeciesDef = {
  key: PetSpeciesKey;
  name: string;
  emoji: string;
  tier: "starter" | "vip";
  trait: string;
  desc: string;
  unlockCoins: number; // starter 未选中另外两只时可用金币解锁；vip 为 0 表示需 VIP
  accent: string;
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
  },
];

export const STARTER_SPECIES_KEYS: PetSpeciesKey[] = ["fox", "dragon", "cat"];

export function petSpeciesDef(species: string): PetSpeciesDef {
  return PET_CATALOG.find((p) => p.key === species) ?? PET_CATALOG[0];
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
  head: "head_straw_hat",
  neck: "neck_red_scarf",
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

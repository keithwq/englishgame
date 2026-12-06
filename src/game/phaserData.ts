// 纯领域层：Phaser 3 垂直切片关卡波次、故事分镜与装扮视觉映射（无 React / Phaser / Prisma 依赖）

import {
  buildBossStageWaves,
  getStoryStageBeats,
  type AgeTier,
  type BeeBeatMode,
  type BeeStoryBeat,
  type LevelCode,
  type NagWave,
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
  type SpellTile,
  type WeakWordSeed,
};

export type PetPassive = {
  label: string;
  extraHints: number;
  startShield: number;
  chargeSpeedMult: number;
};

export function getPetPassive(species: string): PetPassive {
  switch (species) {
    case "dragon":
      return { label: "炽焰守护 · 开局护盾", extraHints: 0, startShield: 1, chargeSpeedMult: 1 };
    case "cat":
      return { label: "夜行敏捷 · 敌速-20%", extraHints: 0, startShield: 0, chargeSpeedMult: 0.8 };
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

export function resolveStoryStage(clearedNodeKeys: string[]): StoryStage {
  const set = new Set(clearedNodeKeys);
  if (set.has("ch1_bee_meadow") && set.has("ch1_nag_bridge")) {
    return "chapter1_done";
  }
  if (set.has("ch1_bee_meadow")) {
    return "act2_ambush";
  }
  return "act1_intro";
}

export function getQuestObjective(stage: StoryStage): QuestObjective {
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

export function getChapter1Cutscene(
  id: CutsceneId,
  petName: string,
  ageMode = "campus",
  petSpecies = "fox",
): StoryDialogueLine[] {
  const isFairytale = ageMode === "fairytale";
  const petPortrait = petSpecies === "fox" ? "/game-art/v9/pet-fox.png" : undefined;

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

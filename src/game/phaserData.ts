// 纯领域层：Phaser 3 垂直切片关卡波次、故事分镜与装扮视觉映射（无 React / Phaser / Prisma 依赖）

export type LevelCode = "primary" | "ket" | "middle" | "high";

export function toLevelCode(code: string): LevelCode {
  if (code === "primary" || code === "ket" || code === "middle" || code === "high") {
    return code;
  }
  return "ket";
}

export type BeeStoryBeat = {
  beatIndex: number;
  beeBubble: string;
  en: string;
  zh: string;
  targetWord: string;
  phonetic: string;
  meaning: string;
  orbs: string[]; // 4 个供点选发射的法球词（含 correctWord）
};

type BeatRaw = {
  beeBubble: string;
  levels: Record<LevelCode, { en: string; zh: string; targetWord: string; phonetic: string; meaning: string; distractors: [string, string, string] }>;
};

const BEE_STORY_RAW: BeatRaw[] = [
  {
    beeBubble: "嗡？谁踩响了树叶！",
    levels: {
      primary: { en: "{pet} walks into a quiet forest.", zh: "{pet}走进了一片安静的森林。", targetWord: "forest", phonetic: "/ˈfɒrɪst/", meaning: "森林", distractors: ["flower", "river", "school"] },
      ket: { en: "{pet} steps into a sunny forest in the morning.", zh: "清晨，{pet}踏进了阳光洒满的森林。", targetWord: "forest", phonetic: "/ˈfɒrɪst/", meaning: "森林", distractors: ["kitchen", "island", "market"] },
      middle: { en: "At dawn, {pet} wandered into a peaceful forest.", zh: "黎明时分，{pet}漫步走进了一片宁静的森林。", targetWord: "peaceful", phonetic: "/ˈpiːsfl/", meaning: "宁静的", distractors: ["nervous", "crowded", "broken"] },
      high: { en: "At dawn, {pet} ventured into an ancient tranquil forest.", zh: "黎明时分，{pet}踏入了一片古老而幽静的森林。", targetWord: "tranquil", phonetic: "/ˈtræŋkwɪl/", meaning: "幽静的", distractors: ["hostile", "chaotic", "fragile"] },
    },
  },
  {
    beeBubble: "哼，那只金罐归我管！",
    levels: {
      primary: { en: "It sees a golden hive on a tree.", zh: "它看见大树上挂着一个金色的蜂巢。", targetWord: "tree", phonetic: "/triː/", meaning: "树", distractors: ["desk", "door", "shoe"] },
      ket: { en: "It notices a shining golden hive high above.", zh: "它发现头顶高处挂着一座闪亮的金色蜂巢。", targetWord: "golden", phonetic: "/ˈɡəʊldən/", meaning: "金色的", distractors: ["wooden", "broken", "frozen"] },
      middle: { en: "A gleaming hive high above caught its attention.", zh: "高处一座泛着微光的蜂巢吸引了它的注意。", targetWord: "attention", phonetic: "/əˈtenʃn/", meaning: "注意", distractors: ["decision", "promise", "mistake"] },
      high: { en: "A radiant hive suspended above captured its curiosity.", zh: "悬于枝头的耀眼蜂巢瞬间勾起了它的好奇心。", targetWord: "curiosity", phonetic: "/ˌkjʊəriˈɒsəti/", meaning: "好奇心", distractors: ["anxiety", "jealousy", "apology"] },
    },
  },
  {
    beeBubble: "别靠太近！我要嗡嗡冲锋啦！",
    levels: {
      primary: { en: "A little bee flies out and feels angry.", zh: "一只小蜜蜂飞了出来，看起来有点生气。", targetWord: "angry", phonetic: "/ˈæŋɡri/", meaning: "生气的", distractors: ["sleepy", "hungry", "thirsty"] },
      ket: { en: "A plump bee buzzes out and looks worried.", zh: "一只圆滚滚的小蜜蜂嗡嗡飞出，显得十分警惕。", targetWord: "worried", phonetic: "/ˈwʌrid/", meaning: "担心的", distractors: ["excited", "bored", "polite"] },
      middle: { en: "A protective bee darted out to guard its home.", zh: "一只尽职的小蜜蜂冲出来守护它的家园。", targetWord: "guard", phonetic: "/ɡɑːd/", meaning: "守卫", distractors: ["forget", "borrow", "cancel"] },
      high: { en: "A vigilant bee emerged swiftly to defend its treasure.", zh: "一只警觉的小蜜蜂迅速现身捍卫它的宝藏。", targetWord: "defend", phonetic: "/dɪˈfend/", meaning: "捍卫", distractors: ["abandon", "ignore", "conceal"] },
    },
  },
  {
    beeBubble: "咦……这是什么香香的魔法？",
    levels: {
      primary: { en: "{pet} shares a sweet leaf with the bee.", zh: "{pet}把一片甜甜的叶子分享给小蜜蜂。", targetWord: "share", phonetic: "/ʃeə(r)/", meaning: "分享", distractors: ["break", "throw", "chase"] },
      ket: { en: "{pet} gently offers a drop of sweet dew.", zh: "{pet}温柔地向小蜜蜂递上一滴甜甜的露水。", targetWord: "gentle", phonetic: "/ˈdʒentl/", meaning: "温柔的", distractors: ["sudden", "noisy", "greedy"] },
      middle: { en: "Instead of fighting, {pet} offered a blossom with kindness.", zh: "{pet}没有争执，而是善意地递上了一朵鲜花。", targetWord: "kindness", phonetic: "/ˈkaɪndnəs/", meaning: "善意", distractors: ["darkness", "laziness", "sadness"] },
      high: { en: "{pet} extended a glowing petal as a gesture of goodwill.", zh: "{pet}伸出一片微光花瓣，传递出善意与诚意。", targetWord: "goodwill", phonetic: "/ˌɡʊdˈwɪl/", meaning: "善意", distractors: ["conflict", "regret", "suspicion"] },
    },
  },
  {
    beeBubble: "嗡~ 原来你是好伙伴呀！",
    levels: {
      primary: { en: "Now they are good friends under the stars.", zh: "现在它们成了星空下的好朋友。", targetWord: "friend", phonetic: "/frend/", meaning: "朋友", distractors: ["spider", "mirror", "pencil"] },
      ket: { en: "Soon they become happy friends in the moonlight.", zh: "很快，它们成了月光下快乐的好朋友。", targetWord: "happy", phonetic: "/ˈhæpi/", meaning: "快乐的", distractors: ["lonely", "silly", "heavy"] },
      middle: { en: "From that night on, their friendship shone brightly.", zh: "从那一夜起，它们的友谊闪闪发光。", targetWord: "friendship", phonetic: "/ˈfrendʃɪp/", meaning: "友谊", distractors: ["hardship", "championship", "ownership"] },
      high: { en: "Beneath the starlit canopy, an enduring bond was forged.", zh: "在星光林冠下，一段长久的羁绊就此缔结。", targetWord: "enduring", phonetic: "/ɪnˈdjʊərɪŋ/", meaning: "持久的", distractors: ["fleeting", "trivial", "reluctant"] },
    },
  },
];

function deterministicOrder(words: string[], salt: number): string[] {
  const arr = [...words];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (i * 5 + salt + arr[i].charCodeAt(0)) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getBeeStoryBeats(courseCode: string, petName: string): BeeStoryBeat[] {
  const lvl = toLevelCode(courseCode);
  return BEE_STORY_RAW.map((raw, idx) => {
    const picked = raw.levels[lvl];
    return {
      beatIndex: idx,
      beeBubble: raw.beeBubble,
      en: picked.en.replaceAll("{pet}", petName),
      zh: picked.zh.replaceAll("{pet}", petName),
      targetWord: picked.targetWord,
      phonetic: picked.phonetic,
      meaning: picked.meaning,
      orbs: deterministicOrder([picked.targetWord, ...picked.distractors], idx + lvl.length),
    };
  });
}

export type NagWave = {
  id: string;
  nagBubble: string;
  meaningHint: string;
  correctWord: string;
  options: string[];
  speed: number; // px/sec
};

const NAG_WAVE_BANK: Record<"basic" | "advanced", Omit<NagWave, "options" | "speed"> & { distractors: [string, string, string] }>[] = [];
void NAG_WAVE_BANK;

const BASIC_NAG_WAVES: (Omit<NagWave, "options"> & { distractors: [string, string, string] })[] = [
  { id: "n1", nagBubble: "怎么还不写「作业」?!", meaningHint: "作业", correctWord: "homework", distractors: ["housework", "network", "firework"], speed: 46 },
  { id: "n2", nagBubble: "「早餐」凉了快吃!", meaningHint: "早餐", correctWord: "breakfast", distractors: ["blanket", "bracket", "backpack"], speed: 50 },
  { id: "n3", nagBubble: "每天要多「练习」懂吗!", meaningHint: "练习", correctWord: "practice", distractors: ["promise", "problem", "present"], speed: 54 },
  { id: "n4", nagBubble: "上课铃响了回「座位」!", meaningHint: "座位", correctWord: "seat", distractors: ["heat", "meat", "neat"], speed: 58 },
  { id: "n5", nagBubble: "「虽然」累但别偷懒!", meaningHint: "虽然", correctWord: "although", distractors: ["because", "before", "without"], speed: 62 },
  { id: "n6", nagBubble: "记住！对人要「友好」!", meaningHint: "友好的", correctWord: "friendly", distractors: ["strictly", "lonely", "angrily"], speed: 65 },
];

const ADV_NAG_WAVES: (Omit<NagWave, "options"> & { distractors: [string, string, string] })[] = [
  { id: "a1", nagBubble: "「尽管」很困也别熬夜!", meaningHint: "尽管", correctWord: "despite", distractors: ["besides", "beyond", "except"], speed: 50 },
  { id: "a2", nagBubble: "做题要有「自信」明白吗!", meaningHint: "自信", correctWord: "confidence", distractors: ["convenience", "condition", "conclusion"], speed: 54 },
  { id: "a3", nagBubble: "效率太慢了快「加速」!", meaningHint: "加速", correctWord: "accelerate", distractors: ["celebrate", "concentrate", "appreciate"], speed: 58 },
  { id: "a4", nagBubble: "听好！别在考场「走神」!", meaningHint: "分散注意力", correctWord: "distraction", distractors: ["direction", "instruction", "attraction"], speed: 62 },
  { id: "a5", nagBubble: "遇到突发状况要「立刻」反应!", meaningHint: "立刻", correctWord: "instantly", distractors: ["patiently", "gradually", "apparently"], speed: 66 },
  { id: "a6", nagBubble: "最后一句！保持「韧性」!", meaningHint: "有韧性的", correctWord: "resilient", distractors: ["reluctant", "relevant", "confident"], speed: 70 },
];

export function getNagWaves(courseCode: string): NagWave[] {
  const lvl = toLevelCode(courseCode);
  const src = lvl === "primary" || lvl === "ket" ? BASIC_NAG_WAVES : ADV_NAG_WAVES;
  return src.map((w, idx) => ({
    id: w.id,
    nagBubble: w.nagBubble,
    meaningHint: w.meaningHint,
    correctWord: w.correctWord,
    options: deterministicOrder([w.correctWord, ...w.distractors], idx * 3 + 1),
    speed: w.speed,
  }));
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
  if (set.has("ft_bee_story") && set.has("cp_boss_teacher")) {
    return "chapter1_done";
  }
  if (set.has("ft_bee_story")) {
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
): StoryDialogueLine[] {
  const isFairytale = ageMode === "fairytale";

  if (id === "intro") {
    return [
      {
        speaker: "narrator",
        name: "星语编年史",
        text: isFairytale
          ? "一阵调皮的夜风吹过月亮钟楼，把魔法故事书里最闪亮的两页吹进了庭院深处……"
          : "深夜十一点，钟楼吹来一阵邪风，把你明天交差的《星语手帐》吹散了整整两页！",
        cameraFocus: "castle",
        sfx: "hint",
      },
      {
        speaker: "fox",
        name: petName,
        portrait: "/game-art/pet-fox.png",
        text: isFairytale
          ? "呜哇！快看东边花坛，发光的书页掉在那里了！没有书页故事就念不下去啦！"
          : "大事不妙！刚才东边花园里闪过金光，第一页肯定掉在那里了，我们快跟过去看看！",
        cameraFocus: "fox",
        sfx: "foxHappy",
      },
      {
        speaker: "bee",
        name: "护蜜小嗡",
        portrait: "/game-art/monster-hastewasp.png",
        text: "嗡嗡！这片金闪闪的发光叶子落在我蜂蜜罐旁，现在归护蜜大队长保管啦！",
        cameraFocus: "bee",
        sfx: "beeBuzz",
      },
      {
        speaker: "fox",
        name: petName,
        portrait: "/game-art/pet-fox.png",
        text: isFairytale
          ? "小蜜蜂只是吓坏了！点一点右边的花园石路，我们过去用温柔的星光词句安抚它吧！"
          : "硬抢肯定会被蛰成包子……沿着石板路往右走，用星光魔法和英文好话哄哄这位守卫吧！",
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
        text: "嗡哼！你这只小狐狸走近干嘛？别以为戴着发光小法杖我就会把金色书页让给你！",
        cameraFocus: "bee",
        sfx: "beeAnnoyed",
      },
      {
        speaker: "fox",
        name: petName,
        portrait: "/game-art/pet-fox.png",
        text: isFairytale
          ? "别害怕呀小嗡，我用甜甜的英语星光帮你把故事拼完整，我们交个朋友好不好？"
          : "冷静点护蜜队长！看我用精准的星光词句把你安抚成自己人——准备发射！",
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
        text: "嗡~ 第一页书还给你！不过小心西边石桥，有个紫色大胖子把另一页叼走啦！",
        cameraFocus: "bee",
        sfx: "beeHappy",
      },
      {
        speaker: "nag",
        name: "絮叨怪·阿糊",
        portrait: "/game-art/monster-confusling.png",
        text: isFairytale
          ? "略略略！最后一页在我手里！想拿回去，先听完我的一百句催眠唠叨！"
          : "哼哼！最后这一页归我啦！「怎么还不写作业？」「早餐凉了快吃！」——接招吧！",
        cameraFocus: "nag",
        sfx: "nagLaunch",
      },
      {
        speaker: "bee",
        name: "护蜜小嗡",
        portrait: "/game-art/monster-hastewasp.png",
        text: "嗡！它怕同义英文魔法弹！只要看准它唠叨弹幕的意思，用对应的英文词反击就能弹回去！",
        cameraFocus: "bee",
      },
      {
        speaker: "fox",
        name: petName,
        portrait: "/game-art/pet-fox.png",
        text: "收到！向左穿过广场石桥，把它的碎碎念全数反弹回去，拿回我们的最后一页！",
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
        text: "哎哟哟，真敢找上门来呀？准备好迎接连环唠叨暴击了吗！",
        cameraFocus: "nag",
        sfx: "nagLaunch",
      },
      {
        speaker: "fox",
        name: petName,
        portrait: "/game-art/pet-fox.png",
        text: "别废话了阿糊！我的星光魔杖早就饥渴难耐啦，上吧！",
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
      text: "两页发光书页化作星尘飞回月亮钟楼，失窃的《星语手帐·第一章》终于完整重现！",
      cameraFocus: "castle",
      sfx: "victory",
    },
    {
      speaker: "bee",
      name: "护蜜小嗡",
      portrait: "/game-art/monster-hastewasp.png",
      text: "嗡嗡~ 谢谢你陪我玩，以后花园东门随时为你敞开，图鉴里也刻上我们的纪念卡啦！",
      cameraFocus: "bee",
      sfx: "beeHappy",
    },
    {
      speaker: "fox",
      name: petName,
      portrait: "/game-art/pet-fox.png",
      text: "第一章通关大吉！现在可以在庭院自由漫步、去衣橱试试新装扮，或者再找他们切磋哦！",
      cameraFocus: "fox",
      sfx: "foxHappy",
    },
  ];
}

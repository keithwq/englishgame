// 单一主线战役领域层：《语宠闯关 · 星语编年史》
// 四条完全独立分龄主线（启蒙童话 / 初中校园 / 高中推理 / 雅思环球实战），按教材词阶注入差异化题目与玩法（无 React / Phaser / Prisma 依赖）

import {
  CP_HALLWAY_BEATS,
  CP_PROCTOR_WAVES,
  GL_AIRPORT_BEATS,
  GL_REBUTTAL_ROUNDS,
  GL_SEMINAR_BEATS,
  GL_SUMMIT_WAVES,
  YT_CRIME_SCENE_BEATS,
  YT_REBUTTAL_ROUNDS,
  type RebuttalRoundRaw,
} from "./content/tierCampaignData";

export type AgeTier = "fairytale" | "campus" | "youth" | "global";
export type AgeModePref = "auto" | AgeTier;
export type LevelCode = "primary" | "ket" | "middle" | "high";
export type LevelBand = LevelCode;
export type CampaignStageKind = "story" | "rebuttal" | "boss";
export type NpcAnchor = "bee" | "nag";
export type EnemyTextureKey =
  | "monster_bee"
  | "monster_nag"
  | "boss_cat"
  | "boss_teacher"
  | "boss_principal"
  | "boss_examiner"
  | "spirit_firefly"
  | "spirit_clock"
  | "spirit_riddle"
  | "spirit_cipher"
  | "spirit_tribunal"
  | "npc_witness"
  | "npc_customs"
  | "npc_seminar";

export type BeeBeatMode = "cast" | "spell";
export type BeeChallengeType = "standard" | "paraphrase" | "dictation";

export type SpellTile = {
  id: number;
  ch: string;
};

export type BeeStoryBeat = {
  beatIndex: number;
  mode: BeeBeatMode;
  challengeType?: BeeChallengeType;
  paraphrasePrompt?: string;
  collocationTag?: string;
  beeBubble: string;
  beeBubbleEn: string;
  cue: string;
  cueEn: string;
  chargeMs: number;
  en: string;
  zh: string;
  targetWord: string;
  phonetic: string;
  meaning: string;
  orbs: string[];
  spellHoles: number[];
  spellTiles: SpellTile[];
};

export type NagWave = {
  id: string;
  nagBubble: string;
  nagBubbleEn: string;
  meaningHint: string;
  correctWord: string;
  options: string[];
  speed: number;
};

export type RebuttalRound = {
  roundIndex: number;
  id: string;
  tag: string;
  opponentBubble: string;
  opponentBubbleEn: string;
  claimEn: string;
  claimZh: string;
  flawHint: string;
  counterEn: string;
  counterZh: string;
  targetWord: string;
  phonetic: string;
  meaning: string;
  verdictZh: string;
  options: string[];
  timeLimitMs: number;
};

export type WeakWordSeed = {
  word: string;
  meaning: string;
  phonetic?: string;
  distractors: string[];
};

export type AgeDifficultyProfile = {
  key: AgeTier;
  name: string;
  badge: string;
  workLabel: string;
  desc: string;
  difficultyLabel: string;
  chapterCode: string;
  chapterTitle: string;
  chapterSubtitle: string;
  chapterIntro: string;
  worldTitle: string;
  firstStageKey: string;
  bossStageKey: string;
  victoryHeadline: string;
  entryGreeting: string;
  zoneSignposts: readonly [string, string, string, string];
  chargeSpeedMult: number;
  castBeatCount: number;
  nagSpeedMult: number;
};

export const AGE_TIER_META: Record<AgeTier, AgeDifficultyProfile> = {
  fairytale: {
    key: "fairytale",
    name: "启蒙童话",
    badge: "童话绘本风",
    workLabel: "双语有声童话绘本",
    desc: "温和节奏 + 萤火糖果桥与失窃书页，专注鼓励与听读绘本",
    difficultyLabel: "温和启蒙",
    chapterCode: "CHAPTER I",
    chapterTitle: "第一章 · 失窃的星语书页",
    chapterSubtitle: "月夜花园寻回散落的星光书页",
    chapterIntro: "夜风吹散了月亮钟楼的《星语编年史》，快去和护蜜小嗡、萤火守卫解开误会，夺回童话书页！",
    worldTitle: "萤火童话星图",
    firstStageKey: "ch1_bee_meadow",
    bossStageKey: "ch1_nag_bridge",
    victoryHeadline: "太棒了，书页归位！",
    entryGreeting: "向东漫步林径，收集星屑找小嗡吧！",
    zoneSignposts: ["西境石桥", "星光庭院", "萤火花径", "东境秘林"],
    chargeSpeedMult: 0.78,
    castBeatCount: 3,
    nagSpeedMult: 0.82,
  },
  campus: {
    key: "campus",
    name: "初中校园",
    badge: "校园时间循环风",
    workLabel: "午夜学园怪谈手帐",
    desc: "标准节奏 + 早八冲刺、宵禁潜行、谜语回廊与毒舌监考官",
    difficultyLabel: "标准校园",
    chapterCode: "ACT I",
    chapterTitle: "第一幕 · 逃离早八时间循环",
    chapterSubtitle: "打破午夜钟楼与月考的无限循环",
    chapterIntro: "闹钟把整座学园困在了周一早八前夕——冲破拖延时钟蜂、宵禁查寝猫与毒舌监考官的重重关卡！",
    worldTitle: "午夜学园探索图",
    firstStageKey: "ch1_cp_clocktower",
    bossStageKey: "ch2_cp_proctor",
    victoryHeadline: "循环打破，满分通关！",
    entryGreeting: "顺着教学楼往前走，赶在早八打铃前冲破时钟封印！",
    zoneSignposts: ["考场正门", "钟楼中庭", "宵禁走廊", "午夜教室"],
    chargeSpeedMult: 1.0,
    castBeatCount: 2,
    nagSpeedMult: 1.0,
  },
  youth: {
    key: "youth",
    name: "高中推理",
    badge: "悬疑法庭推理风",
    workLabel: "星海悬案推理手帐",
    desc: "进阶挑战 + 现场勘查、暗码推演、逻辑反驳战与礼堂裁决",
    difficultyLabel: "高阶推理",
    chapterCode: "CASE 01",
    chapterTitle: "档案 01 · 停摆钟楼悬案",
    chapterSubtitle: "现场取证、暗码破译与法庭控辩交锋",
    chapterIntro: "正午钟楼骤然停摆、档案馆记录遭篡改——搜集物证拆穿伪证，在星海法庭上用精准英文逻辑反驳！",
    worldTitle: "悬案推理调查图",
    firstStageKey: "ch1_yt_crime_scene",
    bossStageKey: "ch2_yt_tribunal",
    victoryHeadline: "证词成立，悬案告破！",
    entryGreeting: "前往东侧档案馆勘查现场，搜集第一份物证！",
    zoneSignposts: ["星海礼堂", "档案大厅", "暗码长廊", "悬案现场"],
    chargeSpeedMult: 1.15,
    castBeatCount: 1,
    nagSpeedMult: 1.15,
  },
  global: {
    key: "global",
    name: "环球实战",
    badge: "雅思学术与跨国实战",
    workLabel: "环球学术与谈判实录",
    desc: "实战高阶 + 国际机场交涉、论文开题答辩、商业反驳与峰会评审",
    difficultyLabel: "雅思实战",
    chapterCode: "MISSION 01",
    chapterTitle: "任务 01 · 跨国峰会与答辩",
    chapterSubtitle: "国际枢纽通关、学术质询与商业谈判交锋",
    chapterIntro: "从国际机场转机应急到海外研讨会论文答辩，再到跨国圆桌谈判——用地道精准的雅思核心词稳控全场！",
    worldTitle: "环球实战航线图",
    firstStageKey: "ch1_gl_airport",
    bossStageKey: "ch2_gl_summit",
    victoryHeadline: "立场稳健，圆满通关！",
    entryGreeting: "前往国际枢纽柜台，开启第一场全真英语实战交涉！",
    zoneSignposts: ["峰会主厅", "国际航站", "研讨大厅", "谈判圆桌"],
    chargeSpeedMult: 1.22,
    castBeatCount: 1,
    nagSpeedMult: 1.22,
  },
};

export function toLevelCode(code: string): LevelCode {
  if (code === "toddler" || code === "primary" || code === "oxford") {
    return "primary";
  }
  if (code === "transition" || code === "ket" || code === "nce") {
    return "ket";
  }
  if (code === "middle" || code === "pet") {
    return "middle";
  }
  if (code === "high" || code === "fce" || code === "ielts") {
    return "high";
  }
  return "ket";
}

export const normalizeLevelBand = toLevelCode;

/** 3–6 岁启蒙档开启无压模式：全程听音/识图选词，无倒计时拆字母拼写与超时扣心 */
export function isNoPressureCourse(courseCode: string): boolean {
  return courseCode === "toddler";
}

export function toBossWaveBand(courseCode: string): "basic" | "advanced" {
  const lvl = toLevelCode(courseCode);
  return lvl === "middle" || lvl === "high" ? "advanced" : "basic";
}

export function resolveAgeTier(courseCode: string, ageMode?: string | null): AgeTier {
  if (
    ageMode === "fairytale" ||
    ageMode === "campus" ||
    ageMode === "youth" ||
    ageMode === "global"
  ) {
    return ageMode;
  }
  if (courseCode === "toddler" || courseCode === "primary" || courseCode === "oxford") {
    return "fairytale";
  }
  if (courseCode === "high" || courseCode === "fce") {
    return "youth";
  }
  if (courseCode === "ielts") {
    return "global";
  }
  return "campus";
}

export function getAgeDifficultyProfile(ageTier: AgeTier): AgeDifficultyProfile {
  return AGE_TIER_META[ageTier];
}

export type CampaignBossDef = {
  key: string;
  name: string;
  title: string;
  image: string;
  mechanicName: string;
  introQuote: string;
  defeatQuote: string;
  roastBio: string;
  coinReward: number;
  replayStageKey: string;
};

export const CAMPAIGN_BOSSES: Record<string, CampaignBossDef> = {
  boss_nag: {
    key: "boss_nag",
    name: "絮叨怪·阿糊",
    title: "石桥碎碎念守卫",
    image: "/game-art/monster-confusling.png",
    mechanicName: "反向唠叨弹幕战",
    introQuote: "哼哼！最后一页童话书页归我啦！先听完我的一百句催眠唠叨再说！",
    defeatQuote: "呜呜……你的英文接梗弹幕比我还快，书页还给你，我先撤啦！",
    roastBio: "盘踞在星光石桥的紫色大胖子，最爱念叨「作业写了吗」「早餐凉了」，只有精准英文反击才能堵住它的嘴。",
    coinReward: 55,
    replayStageKey: "ch1_nag_bridge",
  },
  boss_proctor: {
    key: "boss_proctor",
    name: "毒舌监考官",
    title: "午夜考场终极守门人",
    image: "/game-art/v9/boss-teacher.svg",
    mechanicName: "考场限时弹幕反击战",
    introQuote: "离交卷只剩最后十分钟！连规则和关键词都拼不对，可别想走出早八时间循环！",
    defeatQuote: "零失误交卷、审题滴水不漏——不错，这个月考循环被你亲手打破了！",
    roastBio: "坐镇午夜考场的严厉监考老师，最擅长用“粗心扣分”“审题失误”狂轰滥炸，只有稳准狠拼出对策词才能赢得表扬。",
    coinReward: 65,
    replayStageKey: "ch2_cp_proctor",
  },
  boss_tribunal: {
    key: "boss_tribunal",
    name: "回声裁决者",
    title: "星海法庭首席法官",
    image: "/game-art/v9/spirit-tribunal.svg",
    mechanicName: "高能逻辑弹幕裁决战",
    introQuote: "秒表已经按下。别用含糊臆断来敷衍本庭，用精准的逻辑词弹说服全场！",
    defeatQuote: "论据扎实、证据链严密——星海法庭宣告：停摆悬案真相大白！",
    roastBio: "仅在高中推理终章现身的高阶裁决官，会把所有模糊的词汇逻辑当场驳回。",
    coinReward: 75,
    replayStageKey: "ch2_yt_tribunal",
  },
  boss_summit: {
    key: "boss_summit",
    name: "峰会首席评审",
    title: "跨国峰会终审主席",
    image: "/game-art/v9/boss-examiner.svg",
    mechanicName: "国际议题快反交锋战",
    introQuote: "欢迎来到全球政策终审台！请在高压倒计时下给出最具说服力的专业英文回应。",
    defeatQuote: "视野宏阔、措辞地道而有分寸——这份国际提案获得全体席位认可！",
    roastBio: "执掌跨国峰会与雅思高分评定的资深主考，擅长用宏观议题与严苛追问考验选手的临场反应。",
    coinReward: 85,
    replayStageKey: "ch2_gl_summit",
  },
};

type BeatLevelRaw = {
  en: string;
  zh: string;
  cue: string;
  targetWord: string;
  phonetic: string;
  meaning: string;
  distractors: [string, string, string];
};

type BeatRaw = {
  beeBubble: string;
  beeBubbleEn: string;
  narrationEn: string;
  chargeMs: number;
  levels: Record<LevelCode, BeatLevelRaw>;
};

type WaveRaw = {
  id: string;
  nagBubble: string;
  nagBubbleEn: string;
  meaningHint: string;
  correctWord: string;
  distractors: [string, string, string];
  speed: number;
};

export type EnemyReactionLine = {
  zh: string;
  en: string;
};

export type CampaignStageDef = {
  key: string;
  title: string;
  subtitle: string;
  chapterTag: string;
  exclusivityTag: string;
  ageTiers: AgeTier[];
  kind: CampaignStageKind;
  npcAnchor: NpcAnchor;
  enemyTexture: EnemyTextureKey;
  enemyName: string;
  enemySpeaker: "bee" | "nag";
  enemyHitLines: EnemyReactionLine[];
  enemyMissLine: EnemyReactionLine;
  enemyVictoryLine: EnemyReactionLine;
  coinReward: number;
  castBeatCountOverride?: number;
  bossKey?: string;
  learningGoal: string;
  challengePoint: string;
  grammarFocus: string;
  grammarFocusByLevel?: Partial<Record<LevelCode, string>>;
  grammarCount: number;
  beats?: BeatRaw[];
  bossWaves?: Record<"basic" | "advanced", WaveRaw[]>;
  rebuttalRounds?: RebuttalRoundRaw[];
};

const BEE_MEADOW_BEATS: BeatRaw[] = [
  {
    beeBubble: "嗡！你说这是你的书？先证明给我看，第一句写的是哪儿！",
    beeBubbleEn: "Bzz! Claim this is your book? Prove it—where does line one begin?",
    narrationEn: "Lost Page, Line 1: Tall woods and soft birdsong begin the tale.",
    chargeMs: 12500,
    levels: {
      primary: { en: "{pet} walks into a quiet forest.", zh: "{pet}走进了一片安静的森林。", cue: "失窃书页 · 第 1 行：满眼都是大树和小鸟唱歌的地方", targetWord: "forest", phonetic: "/ˈfɒrɪst/", meaning: "森林", distractors: ["flower", "river", "school"] },
      ket: { en: "{pet} steps into a sunny forest in the morning.", zh: "清晨，{pet}踏进了阳光洒满的森林。", cue: "失窃书页 · 第 1 行：阳光穿过枝叶，旅途由此开启", targetWord: "forest", phonetic: "/ˈfɒrɪst/", meaning: "森林", distractors: ["kitchen", "island", "market"] },
      middle: { en: "At dawn, {pet} wandered into a peaceful forest.", zh: "黎明时分，{pet}漫步走进了一片宁静的森林。", cue: "失窃书页 · 第 1 行：晨雾未散，四周毫无喧嚣之气", targetWord: "peaceful", phonetic: "/ˈpiːsfl/", meaning: "宁静的", distractors: ["nervous", "crowded", "broken"] },
      high: { en: "At dawn, {pet} ventured into an ancient tranquil forest.", zh: "黎明时分，{pet}踏入了一片古老而幽静的森林。", cue: "失窃书页 · 第 1 行：古木参天，天地沉静深邃的质感", targetWord: "tranquil", phonetic: "/ˈtræŋkwɪl/", meaning: "幽静的", distractors: ["hostile", "chaotic", "fragile"] },
    },
  },
  {
    beeBubble: "哼，蒙对一句算你厉害！那枝头挂着的东西你又认得吗？",
    beeBubbleEn: "Hmph, lucky guess! What about the shining sight up in the branches?",
    narrationEn: "Lost Page, Line 2: A glowing hive high above draws the eye.",
    chargeMs: 11500,
    levels: {
      primary: { en: "It sees a golden hive on a tree.", zh: "它看见大树上挂着一个金色的蜂巢。", cue: "失窃书页 · 第 2 行：金色的蜂巢高高挂在绿绿的枝丫上", targetWord: "tree", phonetic: "/triː/", meaning: "树", distractors: ["desk", "door", "shoe"] },
      ket: { en: "It notices a shining golden hive high above.", zh: "它发现头顶高处挂着一座闪亮的金色蜂巢。", cue: "失窃书页 · 第 2 行：阳光折射出如纯正蜂蜜般的暖亮色泽", targetWord: "golden", phonetic: "/ˈɡəʊldən/", meaning: "金色的", distractors: ["wooden", "broken", "frozen"] },
      middle: { en: "A gleaming hive high above caught its attention.", zh: "高处一座泛着微光的蜂巢吸引了它的注意。", cue: "失窃书页 · 第 2 行：搭配 caught its ____，意为一下子被吸引住", targetWord: "attention", phonetic: "/əˈtenʃn/", meaning: "注意", distractors: ["decision", "promise", "mistake"] },
      high: { en: "A radiant hive suspended above captured its curiosity.", zh: "悬于枝头的耀眼蜂巢瞬间勾起了它的好奇心。", cue: "失窃书页 · 第 2 行：见到奇景时忍不住想凑近一探究竟的心境", targetWord: "curiosity", phonetic: "/ˌkjʊəriˈɒsəti/", meaning: "好奇心", distractors: ["anxiety", "jealousy", "apology"] },
    },
  },
  {
    beeBubble: "别往蜜罐凑！先读明白这一行里是谁在发脾气！",
    beeBubbleEn: "Step back from my honey! See who is fuming in line three first!",
    narrationEn: "Lost Page, Line 3: The little keeper darts out to protect its hive.",
    chargeMs: 13500,
    levels: {
      primary: { en: "A little bee flies out and feels angry.", zh: "一只小蜜蜂飞了出来，看起来有点生气。", cue: "失窃书页 · 第 3 行：小蜜蜂鼓起小脸，气呼呼地飞了出来", targetWord: "angry", phonetic: "/ˈæŋɡri/", meaning: "生气的", distractors: ["sleepy", "hungry", "thirsty"] },
      ket: { en: "A plump bee buzzes out and looks worried.", zh: "一只圆滚滚的小蜜蜂嗡嗡飞出，显得十分警惕。", cue: "失窃书页 · 第 3 行：生怕宝贝蜜罐遭窃而紧绷不安心神", targetWord: "worried", phonetic: "/ˈwʌrid/", meaning: "担心的", distractors: ["excited", "bored", "polite"] },
      middle: { en: "A protective bee darted out to guard its home.", zh: "一只尽职的小蜜蜂冲出来守护它的家园。", cue: "失窃书页 · 第 3 行：拦在蜂巢入口，寸步不让地护住地盘", targetWord: "guard", phonetic: "/ɡɑːd/", meaning: "守卫", distractors: ["forget", "borrow", "cancel"] },
      high: { en: "A vigilant bee emerged swiftly to defend its treasure.", zh: "一只警觉的小蜜蜂迅速现身捍卫它的宝藏。", cue: "失窃书页 · 第 3 行：挺身迎击来客、誓不退让的动作", targetWord: "defend", phonetic: "/dɪˈfend/", meaning: "捍卫", distractors: ["abandon", "ignore", "conceal"] },
    },
  },
  {
    beeBubble: "咦……书页的星光暖暖的，你递过来的心意是什么呀？",
    beeBubbleEn: "Huh... the page feels so warm. What kind gift are you offering me?",
    narrationEn: "Lost Page, Line 4: Offering a sweet gift with a warm heart.",
    chargeMs: 14500,
    levels: {
      primary: { en: "{pet} shares a sweet leaf with the bee.", zh: "{pet}把一片甜甜的叶子分享给小蜜蜂。", cue: "失窃书页 · 第 4 行：把甜甜的好东西分一半给小伙伴", targetWord: "share", phonetic: "/ʃeə(r)/", meaning: "分享", distractors: ["break", "throw", "chase"] },
      ket: { en: "{pet} gently offers a drop of sweet dew.", zh: "{pet}温柔地向小蜜蜂递上一滴甜甜的露水。", cue: "失窃书页 · 第 4 行：放轻动作、生怕惊吓到小家伙的柔缓神态", targetWord: "gentle", phonetic: "/ˈdʒentl/", meaning: "温柔的", distractors: ["sudden", "noisy", "greedy"] },
      middle: { en: "Instead of fighting, {pet} offered a blossom with kindness.", zh: "{pet}没有争执，而是善意地递上了一朵鲜花。", cue: "失窃书页 · 第 4 行：化解敌意的温暖体贴与包容之心", targetWord: "kindness", phonetic: "/ˈkaɪndnəs/", meaning: "善意", distractors: ["darkness", "laziness", "sadness"] },
      high: { en: "{pet} extended a glowing petal as a gesture of goodwill.", zh: "{pet}伸出一片微光花瓣，传递出善意与诚意。", cue: "失窃书页 · 第 4 行：化干戈为玉帛、释出友好的诚挚心意", targetWord: "goodwill", phonetic: "/ˌɡʊdˈwɪl/", meaning: "善意", distractors: ["conflict", "regret", "suspicion"] },
    },
  },
  {
    beeBubble: "嗡~ 我好像真的不生气了……快把最后一句也点亮吧！",
    beeBubbleEn: "Bzz~ I guess I'm not mad anymore... light up the final line too!",
    narrationEn: "Lost Page, Line 5: Two companions walking side by side under the stars.",
    chargeMs: 13500,
    levels: {
      primary: { en: "Now they are good friends under the stars.", zh: "现在它们成了星空下的好朋友。", cue: "失窃书页 · 第 5 行：一起手拉手开心玩耍的好伙伴（单数）", targetWord: "friend", phonetic: "/frend/", meaning: "朋友", distractors: ["spider", "mirror", "pencil"] },
      ket: { en: "Soon they become happy friends in the moonlight.", zh: "很快，它们成了月光下快乐的好朋友。", cue: "失窃书页 · 第 5 行：冰释前嫌后，月色下由衷扬起的笑意", targetWord: "happy", phonetic: "/ˈhæpi/", meaning: "快乐的", distractors: ["lonely", "silly", "heavy"] },
      middle: { en: "From that night on, their friendship shone brightly.", zh: "从那一夜起，它们的友谊闪闪发光。", cue: "失窃书页 · 第 5 行：两位伙伴跨越夜色长存的深厚情谊", targetWord: "friendship", phonetic: "/ˈfrendʃɪp/", meaning: "友谊", distractors: ["hardship", "championship", "ownership"] },
      high: { en: "Beneath the starlit canopy, an enduring bond was forged.", zh: "在星光林冠下，一段长久的羁绊就此缔结。", cue: "失窃书页 · 第 5 行：经得起岁月考验、久久不褪色的模样", targetWord: "enduring", phonetic: "/ɪnˈdjʊərɪŋ/", meaning: "持久的", distractors: ["fleeting", "trivial", "reluctant"] },
    },
  },
];

const FT_FIREFLY_BEATS: BeatRaw[] = [
  {
    beeBubble: "呼呼~ 林间夜色浓，猜对这缕微光才放你过花门哦！",
    beeBubbleEn: "Heehee~ The woods are dark—name this soft glow before passing the gate!",
    narrationEn: "Nature: A warm glow chasing away the dark night.",
    chargeMs: 13500,
    levels: {
      primary: { en: "A soft light guides {pet} across the garden.", zh: "柔和的光芒引导{pet}穿过花园。", cue: "自然 · 在黑夜里照亮前方的光", targetWord: "light", phonetic: "/laɪt/", meaning: "光亮", distractors: ["cloud", "stone", "chair"] },
      ket: { en: "A warm lantern glows beside the garden gate.", zh: "花园门口亮着一盏温暖的灯笼。", cue: "物件 · 提在手里或挂在门边的发光灯", targetWord: "lantern", phonetic: "/ˈlæntən/", meaning: "灯笼", distractors: ["blanket", "pocket", "ticket"] },
      middle: { en: "A gentle beam illuminated the stepping stones ahead.", zh: "一束柔和的光照亮了前方的垫脚石。", cue: "动作 · 让原本昏暗的地方亮起来（动词）", targetWord: "illuminate", phonetic: "/ɪˈluːmɪneɪt/", meaning: "照亮", distractors: ["hesitate", "decorate", "separate"] },
      high: { en: "A radiant glow dispersed the twilight shadows.", zh: "耀眼的微光驱散了暮色的阴影。", cue: "动词 · 让雾气或阴影散开", targetWord: "disperse", phonetic: "/dɪˈspɜːs/", meaning: "驱散", distractors: ["preserve", "emerge", "confirm"] },
    },
  },
  {
    beeBubble: "溪水叮咚响，不点亮过河的法宝可走不过去哟！",
    beeBubbleEn: "Listen to the rushing stream—you cannot cross without naming our path!",
    narrationEn: "Crossing: Arching safely over the silver stream.",
    chargeMs: 13000,
    levels: {
      primary: { en: "{pet} walks onto a small wooden bridge.", zh: "{pet}走上了一座小小的木桥。", cue: "建筑 · 架在小溪两岸让行人通过", targetWord: "bridge", phonetic: "/brɪdʒ/", meaning: "桥", distractors: ["pencil", "banana", "jacket"] },
      ket: { en: "Silver water flows quietly under the stone bridge.", zh: "银色的溪水在石桥下静静流淌。", cue: "结构 · 连接两岸的小桥", targetWord: "bridge", phonetic: "/brɪdʒ/", meaning: "桥", distractors: ["castle", "forest", "market"] },
      middle: { en: "Crystal ripples shimmered beneath the ancient arch.", zh: "晶莹的涟漪在古老的拱桥下闪烁。", cue: "动作 · 水面在月光下泛着微光", targetWord: "shimmer", phonetic: "/ˈʃɪmə(r)/", meaning: "闪烁微光", distractors: ["whisper", "wander", "shiver"] },
      high: { en: "The wooden span arched gracefully across the brook.", zh: "木桥优雅地凌空架在小溪两岸。", cue: "名词 · 桥身跨越两岸的跨度", targetWord: "span", phonetic: "/spæn/", meaning: "跨度；桥孔", distractors: ["shore", "cliff", "flame"] },
    },
  },
  {
    beeBubble: "嘻嘻，水面上飘着甜甜的小礼物，看你认不认得！",
    beeBubbleEn: "Hehe, a sweet little treat is floating right by—do you recognize it?",
    narrationEn: "Treasure: Something sweet tucked inside a woven holder.",
    chargeMs: 14000,
    levels: {
      primary: { en: "There is a sweet candy inside the basket.", zh: "篮子里装了一颗甜甜的糖果。", cue: "零食 · 小朋友最爱的甜味糖果", targetWord: "candy", phonetic: "/ˈkændi/", meaning: "糖果", distractors: ["river", "table", "mouse"] },
      ket: { en: "We find a bright sugar jar inside the wicker basket.", zh: "我们在藤篮里发现了一罐亮晶晶的糖果。", cue: "物件 · 用来装礼物和点心的提篮", targetWord: "basket", phonetic: "/ˈbɑːskɪt/", meaning: "篮子", distractors: ["mirror", "pillow", "bottle"] },
      middle: { en: "Inside lay a sparkling jar of wildflower honey.", zh: "里面静静放着一罐闪闪发光的野花蜂蜜。", cue: "形容词 · 像星星一样一闪一闪发亮", targetWord: "sparkling", phonetic: "/ˈspɑːklɪŋ/", meaning: "闪闪发光的", distractors: ["freezing", "crowded", "boring"] },
      high: { en: "Inside rested a delicate vial of golden nectar.", zh: "里面安放着一瓶精致的金色花蜜。", cue: "名词 · 花朵酿成的甘露花蜜", targetWord: "nectar", phonetic: "/ˈnektə(r)/", meaning: "花蜜", distractors: ["anchor", "velvet", "marble"] },
    },
  },
  {
    beeBubble: "萤火虫都围上来啦，用开心的话回应它们吧！",
    beeBubbleEn: "The fireflies are swarming around us—answer them with a happy word!",
    narrationEn: "Joy: Tiny glowing bugs twirling through the evening air.",
    chargeMs: 14000,
    levels: {
      primary: { en: "Every little bird begins to smile happily.", zh: "每一只小鸟都开心地笑了起来。", cue: "表情 · 嘴角扬起开心的笑", targetWord: "smile", phonetic: "/smaɪl/", meaning: "微笑", distractors: ["sleep", "climb", "drink"] },
      ket: { en: "The tiny fireflies dance around {pet} with joy.", zh: "小萤火虫开心地围着{pet}翩翩起舞。", cue: "动作 · 随着音乐轻盈地跳舞", targetWord: "dance", phonetic: "/dɑːns/", meaning: "跳舞", distractors: ["hurry", "shout", "knock"] },
      middle: { en: "Golden fireflies circled cheerfully through the cool breeze.", zh: "金色的萤火虫在凉爽的微风中欢快盘旋。", cue: "天气 · 傍晚轻轻拂过面颊的小风", targetWord: "breeze", phonetic: "/briːz/", meaning: "微风", distractors: ["storm", "smoke", "frost"] },
      high: { en: "Luminous fireflies wove ribbons of light across the dusk.", zh: "发光的萤火虫在暮色里织出一道道光带。", cue: "形容词 · 自身散发柔和光芒的", targetWord: "luminous", phonetic: "/ˈluːmɪnəs/", meaning: "发光的", distractors: ["envious", "cautious", "anxious"] },
    },
  },
  {
    beeBubble: "太暖啦！念出这句温柔的结语，萤火书页送给你！",
    beeBubbleEn: "So warm! Complete this gentle closing line and the firefly page is yours!",
    narrationEn: "Warmth: A gentle feeling shared when hearts agree.",
    chargeMs: 13500,
    levels: {
      primary: { en: "{pet} sends a warm thank to every helper.", zh: "{pet}向每一位小伙伴送上温暖的感谢。", cue: "礼貌 · 别人帮了忙之后要说的词", targetWord: "thank", phonetic: "/θæŋk/", meaning: "感谢", distractors: ["bring", "clean", "teach"] },
      ket: { en: "With a cheerful laugh, we promise to meet again.", zh: "伴着欢快的笑声，我们约定下次再见。", cue: "动作 · 彼此定下的美好约定", targetWord: "promise", phonetic: "/ˈprɒmɪs/", meaning: "约定；承诺", distractors: ["problem", "present", "practice"] },
      middle: { en: "The meadow echoed with warmth and gratitude.", zh: "整片草甸都回荡着温暖与感激之情。", cue: "情感 · 发自内心的感恩与感谢（名词）", targetWord: "gratitude", phonetic: "/ˈɡrætɪtjuːd/", meaning: "感激", distractors: ["altitude", "attitude", "solitude"] },
      high: { en: "A quiet sense of harmony settled over the valley.", zh: "一份宁静的和谐气息笼罩了整座山谷。", cue: "名词 · 万物融洽共处的状态", targetWord: "harmony", phonetic: "/ˈhɑːməni/", meaning: "和谐", distractors: ["mystery", "gravity", "victory"] },
    },
  },
];

const CP_CLOCKTOWER_BEATS: BeatRaw[] = [
  {
    beeBubble: "滴滴滴！赖床鬼，太阳都晒屁股啦，还不醒醒？",
    beeBubbleEn: "Beep beep! Sleepyhead, the sun is already up—why aren't you awake?!",
    narrationEn: "Morning rush: Loud ringing by your bed when you still want rest.",
    chargeMs: 18000,
    levels: {
      primary: { en: "The clock rings five times beside the bed.", zh: "闹钟在床边响了整整五声。", cue: "日常 · 放在床头用来看时间的钟", targetWord: "clock", phonetic: "/klɒk/", meaning: "时钟", distractors: ["bread", "shoe", "plate"] },
      ket: { en: "My loud alarm rings five times, yet the blanket holds me.", zh: "吵闹的闹钟响了五遍，可被子把我死死封印在床上。", cue: "早八闹剧 · 床头连响五声仍困在被窝，结合英文句意补全", targetWord: "alarm", phonetic: "/əˈlɑːm/", meaning: "闹钟", distractors: ["album", "pillow", "window"] },
      middle: { en: "Despite five loud alarms, gravity on my pillow felt ten times stronger.", zh: "尽管闹钟响了五轮，枕头上的重力依然强了十倍。", cue: "介词 · 尽管有各种阻拦，依然……", targetWord: "despite", phonetic: "/dɪˈspaɪt/", meaning: "尽管", distractors: ["besides", "between", "through"] },
      high: { en: "Notwithstanding repeated alarms, slumber proved overwhelmingly tempting.", zh: "尽管闹钟接连响起，困意却依然极具诱惑力。", cue: "状态 · 差点让你迟到的睡意", targetWord: "slumber", phonetic: "/ˈslʌmbə(r)/", meaning: "睡眠", distractors: ["thunder", "timber", "chamber"] },
    },
  },
  {
    beeBubble: "哈哈，你书桌乱成一团，大橘猫都快把你的本子压扁啦！",
    beeBubbleEn: "Haha, your desk is a mess—that orange cat is squashing your study pages!",
    narrationEn: "School desk: Saving your study pages before heading out.",
    chargeMs: 18000,
    levels: {
      primary: { en: "{pet} finds my English book under the chair.", zh: "{pet}在椅子底下找到了我的英语书。", cue: "文具 · 用来读书学习的一本本子", targetWord: "book", phonetic: "/bʊk/", meaning: "书", distractors: ["milk", "tree", "star"] },
      ket: { en: "Even worse, the orange cat sits right on my homework!", zh: "更离谱的是，大橘猫正一屁股坐在我的作业上！", cue: "早八书桌 · 大橘猫一屁股坐上了什么？分辨 -work 形近词", targetWord: "homework", phonetic: "/ˈhəʊmwɜːk/", meaning: "家庭作业", distractors: ["housework", "network", "firework"] },
      middle: { en: "I managed to rescue my messy notebook from the cat's paws.", zh: "我好不容易从猫爪下抢回了自己凌乱的笔记本。", cue: "动词 · 把处于危险中的东西救回来", targetWord: "rescue", phonetic: "/ˈreskjuː/", meaning: "营救", distractors: ["refuse", "repeat", "reduce"] },
      high: { en: "I salvaged my crumpled assignment seconds before departure.", zh: "我在出发前几秒抢救回了皱巴巴的作业。", cue: "名词 · 老师布置的书面作业任务", targetWord: "assignment", phonetic: "/əˈsaɪnmənt/", meaning: "作业；任务", distractors: ["amusement", "apartment", "agreement"] },
    },
  },
  {
    beeBubble: "时间不等人咯！再磨蹭一秒你可就赶不上早八啦！",
    beeBubbleEn: "Time waits for nobody! Stall one more second and you'll miss morning class!",
    narrationEn: "Departure: Grabbing your school bag and rushing out the door.",
    chargeMs: 22000,
    levels: {
      primary: { en: "I put on my coat and run outside.", zh: "我穿上外套冲出了家门。", cue: "方位 · 走出屋子来到门外", targetWord: "outside", phonetic: "/ˌaʊtˈsaɪd/", meaning: "外面", distractors: ["bedroom", "kitchen", "morning"] },
      ket: { en: "I grab my backpack and dash into the cool street.", zh: "我一把抓起书包，冲进了微凉的街道。", cue: "匆忙出门 · 一把抓起随身装备冲向街道，按空位补全拼写", targetWord: "backpack", phonetic: "/ˈbækpæk/", meaning: "双肩包", distractors: ["suitcase", "raincoat", "postcard"] },
      middle: { en: "I grabbed my bag and dashed out before round two of nagging began.", zh: "趁第二轮唠叨还没开始，我抓起书包夺门而出。", cue: "动词 · 火急火燎地猛冲出去", targetWord: "dash", phonetic: "/dæʃ/", meaning: "猛冲", distractors: ["wash", "wish", "push"] },
      high: { en: "Slinging my satchel over one shoulder, I sprinted down the lane.", zh: "我单肩甩上背包，沿着小巷全力冲刺。", cue: "动词 · 短距离全速奔跑", targetWord: "sprint", phonetic: "/sprɪnt/", meaning: "全速冲刺", distractors: ["stroll", "shrink", "sketch"] },
    },
  },
  {
    beeBubble: "只剩六十秒打铃！就凭这速度，追得上我的秒针吗？",
    beeBubbleEn: "Sixty seconds left! At that slow pace, can you really outrun my clock hands?",
    narrationEn: "Countdown: Moving faster as the tower chime draws near.",
    chargeMs: 22000,
    levels: {
      primary: { en: "We run fast and watch the big tower.", zh: "我们飞快地跑着，望向高大的钟楼。", cue: "动作 · 抬起双眼注视着钟表", targetWord: "watch", phonetic: "/wɒtʃ/", meaning: "看；手表", distractors: ["sleep", "paint", "smile"] },
      ket: { en: "{pet} cheers me on as we speed past the corner.", zh: "{pet}大声给我加油，我们飞速掠过街角。", cue: "冲刺拐角 · 伙伴为你助威，看英文语境补全动作词拼写", targetWord: "speed", phonetic: "/spiːd/", meaning: "速度；加速", distractors: ["speak", "sleep", "spend"] },
      middle: { en: "With {pet} cheering beside me, we accelerated smoothly past the gate.", zh: "在{pet}的助威声中，我们丝滑加速冲过了大门。", cue: "动词 · 不断提升速度往前赶", targetWord: "accelerate", phonetic: "/əkˈseləreɪt/", meaning: "加速", distractors: ["celebrate", "appreciate", "concentrate"] },
      high: { en: "Refusing to concede defeat, we surged through the crowded plaza.", zh: "绝不认输的我们奋力穿过拥挤的广场。", cue: "动词 · 像潮水般猛然向前涌去", targetWord: "surge", phonetic: "/sɜːdʒ/", meaning: "猛冲；涌动", distractors: ["merge", "pause", "yield"] },
    },
  },
  {
    beeBubble: "叮当！最后半秒，看你能不能踩着铃声冲进教室！",
    beeBubbleEn: "Ding-dong! Half a second left—let's see if you make it in time!",
    narrationEn: "Arrival: Reaching the classroom right as class begins.",
    chargeMs: 20000,
    levels: {
      primary: { en: "I reach the classroom before the bell.", zh: "我在铃声响起前跑进了教室。", cue: "声音 · 提醒上下课的铃声", targetWord: "bell", phonetic: "/bel/", meaning: "铃声", distractors: ["ball", "doll", "hill"] },
      ket: { en: "I slide into my seat one second before the bell rings.", zh: "就在打铃前一秒，我滑进了自己的座位。", cue: "踩点进班 · 打铃前一秒滑进教室里的位置，补全拼写", targetWord: "seat", phonetic: "/siːt/", meaning: "座位", distractors: ["heat", "meat", "neat"] },
      middle: { en: "I crossed the threshold half a second before the final chime echoed.", zh: "在钟声回荡前的最后半秒，我精准跨进了门槛。", cue: "名词 · 踏进教室大门的那道门槛", targetWord: "threshold", phonetic: "/ˈθreʃhəʊld/", meaning: "门槛", distractors: ["blackboard", "cupboard", "playground"] },
      high: { en: "I arrived with sheer precision just as the chimes resonated.", zh: "就在钟声回响的刹那，我分秒不差地抵达了。", cue: "名词 · 分毫不差的精确度", targetWord: "precision", phonetic: "/prɪˈsɪʒn/", meaning: "精确", distractors: ["collision", "confusion", "occasion"] },
    },
  },
];

const YT_CIPHER_BEATS: BeatRaw[] = [
  {
    beeBubble: "正午时分指针却纹丝不动——面对这桩怪事，你先看破了什么？",
    beeBubbleEn: "The noon clock hands won't budge an inch—what odd detail do you notice first?",
    narrationEn: "Mystery: Both hands on the giant dial halted at noon.",
    chargeMs: 11500,
    levels: {
      primary: { en: "The big clock stops at nine o'clock.", zh: "大钟停在了九点整。", cue: "动词 · 指针不再继续走动", targetWord: "stop", phonetic: "/stɒp/", meaning: "停止", distractors: ["jump", "swim", "sing"] },
      ket: { en: "Although noon sunlight fills the plaza, the clock froze at nine.", zh: "尽管正午阳光照亮广场，大钟却定格在了九点。", cue: "动词 · 像被冰冻住一样一动不动", targetWord: "freeze", phonetic: "/friːz/", meaning: "冻结；停住", distractors: ["choose", "bounce", "change"] },
      middle: { en: "Under the midday glare, the coastal clocktower halted suddenly.", zh: "正午骄阳下，海滨钟楼突然停摆。", cue: "副词 · 毫无预兆、一下子发生", targetWord: "suddenly", phonetic: "/ˈsʌdənli/", meaning: "突然地", distractors: ["carefully", "quietly", "normally"] },
      high: { en: "Under the midday glare, the coastal clocktower mysteriously halted.", zh: "正午骄阳下，海滨钟楼神秘地停摆了。", cue: "副词 · 充满神秘色彩、令人费解地", targetWord: "mysteriously", phonetic: "/mɪˈstɪəriəsli/", meaning: "神秘地", distractors: ["obviously", "previously", "generously"] },
    },
  },
  {
    beeBubble: "石阶上留着半张撕碎的日程表，外行可看不出它的分量。",
    beeBubbleEn: "Half a torn schedule lies on these stone steps—an amateur would miss its value.",
    narrationEn: "Investigation: Half a torn schedule lying on the stone steps.",
    chargeMs: 11500,
    levels: {
      primary: { en: "We find a paper note on the stairs.", zh: "我们在台阶上发现了一张纸条。", cue: "建筑 · 一级一级的楼梯台阶", targetWord: "stairs", phonetic: "/steəz/", meaning: "楼梯", distractors: ["apples", "clouds", "trains"] },
      ket: { en: "Half of a torn schedule lay on the steps with a clear clue.", zh: "台阶上躺着半张撕破的日程表，带着清晰线索。", cue: "侦探 · 用来破案的关键提示", targetWord: "clue", phonetic: "/kluː/", meaning: "线索", distractors: ["glue", "blue", "shoe"] },
      middle: { en: "A torn schedule on the marble steps revealed a critical clue.", zh: "大理石台阶上的半张日程表揭露了一条关键线索。", cue: "形容词 · 对解开谜题至关重要的", targetWord: "critical", phonetic: "/ˈkrɪtɪkl/", meaning: "关键的", distractors: ["musical", "typical", "medical"] },
      high: { en: "The fragmented timetable yielded an indispensable clue.", zh: "残缺的时刻表提供了一条不可或缺的线索。", cue: "形容词 · 绝对少不了、必不可少的", targetWord: "indispensable", phonetic: "/ˌɪndɪˈspensəbl/", meaning: "不可或缺的", distractors: ["unavoidable", "unforgettable", "comfortable"] },
    },
  },
  {
    beeBubble: "别靠直觉瞎猜，对照塔楼投影的角度，亮出你的推演！",
    beeBubbleEn: "Don't rely on blind luck—study those tower shadows and show me your reasoning!",
    narrationEn: "Reasoning: Studying the shadow angles to uncover what happened.",
    chargeMs: 12500,
    levels: {
      primary: { en: "{pet} checks the shadow and finds the truth.", zh: "{pet}观察影子，发现了真相。", cue: "名词 · 事情真正的样子", targetWord: "truth", phonetic: "/truːθ/", meaning: "真相", distractors: ["lunch", "mouth", "month"] },
      ket: { en: "{pet} compares the shadow angle and spots the mistake.", zh: "{pet}对比影子角度，一眼看出了隐藏的破绽。", cue: "动词 · 把两样东西放在一起对照", targetWord: "compare", phonetic: "/kəmˈpeə(r)/", meaning: "对比", distractors: ["prepare", "repair", "repeat"] },
      middle: { en: "By analyzing the shadow angles, {pet} proved the clock was altered.", zh: "通过分析投影角度，{pet}证明时钟曾被人改动。", cue: "动词 · 细致拆解研究数据或现象", targetWord: "analyze", phonetic: "/ˈænəlaɪz/", meaning: "分析", distractors: ["apologize", "memorize", "organize"] },
      high: { en: "Scrutinizing the shifting shadows, {pet} deduced intentional tampering.", zh: "审视着偏移的阴影，{pet}推断出有人刻意篡改。", cue: "动词 · 严谨推论得出结论", targetWord: "deduce", phonetic: "/dɪˈdjuːs/", meaning: "推断", distractors: ["reduce", "induce", "produce"] },
    },
  },
  {
    beeBubble: "零散的线索正在收拢，它们究竟指向礼堂里的哪一处？",
    beeBubbleEn: "Every scattered fragment is closing in—where does the trail lead?",
    narrationEn: "Trail: Every sign points upstairs toward the grand hall.",
    chargeMs: 13000,
    levels: {
      primary: { en: "Every sign points to the afternoon speech match.", zh: "所有迹象都指向下午的演讲比赛。", cue: "活动 · 站在台上用英文演讲", targetWord: "speech", phonetic: "/spiːtʃ/", meaning: "演讲", distractors: ["garden", "window", "orange"] },
      ket: { en: "All evidence points directly to the debate hall upstairs.", zh: "全部证据都直指楼上的辩论大厅。", cue: "推理 · 能够证明事实的依据", targetWord: "evidence", phonetic: "/ˈevɪdəns/", meaning: "证据", distractors: ["accident", "incident", "sentence"] },
      middle: { en: "Every fragment of evidence converged on the grand debate hall.", zh: "每一条证据碎片都汇聚到了宏伟的辩论礼堂。", cue: "动词 · 从四面八方集中到同一处", targetWord: "converge", phonetic: "/kənˈvɜːdʒ/", meaning: "汇聚", distractors: ["conserve", "convert", "confuse"] },
      high: { en: "Every corroborating fragment corroborated our central hypothesis.", zh: "每一份佐证碎片都印证了我们的核心假设。", cue: "名词 · 有待验证的推理假设", targetWord: "hypothesis", phonetic: "/haɪˈpɒθəsɪs/", meaning: "假设", distractors: ["emphasis", "analysis", "synthesis"] },
    },
  },
  {
    beeBubble: "对手的匿名信看似天衣无缝——有本事就当场拆穿它！",
    beeBubbleEn: "Their anonymous letter looks airtight—prove you can tear it apart right here!",
    narrationEn: "Counterattack: Breaking the weak claim with clear thinking.",
    chargeMs: 12500,
    levels: {
      primary: { en: "We must check every word very carefully.", zh: "我们必须仔细核对每一个词。", cue: "动词 · 认真检查有没有出错", targetWord: "check", phonetic: "/tʃek/", meaning: "核对", distractors: ["sleep", "drink", "catch"] },
      ket: { en: "{pet} spots three flaws and turns the tables with logic.", zh: "{pet}抓出三个漏洞，靠严谨思路反客为主。", cue: "思维 · 严密的推理条理", targetWord: "logic", phonetic: "/ˈlɒdʒɪk/", meaning: "逻辑", distractors: ["magic", "music", "topic"] },
      middle: { en: "{pet} exposed three logical flaws, reversing the entire situation.", zh: "{pet}揭露了三处逻辑漏洞，彻底扭转了局势。", cue: "动词 · 把隐藏的破绽揭穿出来", targetWord: "expose", phonetic: "/ɪkˈspəʊz/", meaning: "揭露", distractors: ["expect", "explore", "explain"] },
      high: { en: "{pet} dismantled the flawed premise with devastating clarity.", zh: "{pet}以犀利清晰的论证拆穿了站不住脚的前提。", cue: "名词 · 作为推理起点的前提条件", targetWord: "premise", phonetic: "/ˈpremɪs/", meaning: "前提", distractors: ["promise", "practice", "purpose"] },
    },
  },
];

const CP_RIDDLE_BEATS: BeatRaw[] = [
  {
    beeBubble: "嘻嘻，敢捡起本守门人的烫金卡片，先认出卡片上的地方吧！",
    beeBubbleEn: "Hehe, brave enough to touch my golden riddle card? Name the place pictured on it first!",
    narrationEn: "Corridor: A gilded puzzle card resting beside the bookshelves.",
    chargeMs: 12000,
    levels: {
      primary: { en: "I find a gold card near the library.", zh: "我在图书馆旁边发现了一张金卡片。", cue: "校园 · 摆满书架让大家借书的地方", targetWord: "library", phonetic: "/ˈlaɪbrəri/", meaning: "图书馆", distractors: ["kitchen", "bedroom", "garden"] },
      ket: { en: "Outside the library, I receive a golden card with a riddle.", zh: "刚出图书馆，我收到一张印着谜语的金色卡片。", cue: "趣味 · 需要动脑筋猜答案的谜题", targetWord: "riddle", phonetic: "/ˈrɪdl/", meaning: "谜语", distractors: ["middle", "little", "bottle"] },
      middle: { en: "Beside the library entrance lay a gilded card bearing an enigma.", zh: "图书馆入口旁放着一张写有谜题的烫金卡片。", cue: "方位 · 走进大楼的大门入口", targetWord: "entrance", phonetic: "/ˈentrəns/", meaning: "入口", distractors: ["distance", "instance", "sentence"] },
      high: { en: "Beside the archive archway lay an inscribed parchment enigma.", zh: "档案馆拱门旁静静放着一张刻有谜题的羊皮纸。", cue: "名词 · 令人费解的深奥谜题", targetWord: "enigma", phonetic: "/ɪˈnɪɡmə/", meaning: "谜题", distractors: ["stigma", "drama", "cinema"] },
    },
  },
  {
    beeBubble: "卡片上的战书你接是不接？先接住我抛出的第一道考题！",
    beeBubbleEn: "Will you accept my card's dare? Catch the very first puzzle I toss your way!",
    narrationEn: "Invitation: A tricky puzzle daring us to find the answer.",
    chargeMs: 12500,
    levels: {
      primary: { en: "The note asks a clever question.", zh: "纸条上写着一个巧妙的问题。", cue: "课堂 · 需要你动脑筋回答的问题", targetWord: "question", phonetic: "/ˈkwestʃən/", meaning: "问题", distractors: ["window", "pencil", "orange"] },
      ket: { en: "The message invites us to pass the clocktower test.", zh: "这段信息邀请我们闯过钟楼考验。", cue: "通讯 · 卡片上传达的消息内容", targetWord: "message", phonetic: "/ˈmesɪdʒ/", meaning: "信息", distractors: ["village", "package", "passage"] },
      middle: { en: "It challenged us to solve the clocktower's signature puzzle.", zh: "它向我们下战书，要解开钟楼的招牌谜题。", cue: "动词/名词 · 迎难而上的挑战", targetWord: "challenge", phonetic: "/ˈtʃælɪndʒ/", meaning: "挑战", distractors: ["exchange", "arrange", "manage"] },
      high: { en: "The inscription dared us to unravel a labyrinthine paradox.", zh: "铭文向我们发起挑战，去解开一个错综复杂的悖论。", cue: "名词 · 看似自相矛盾却蕴含哲理的话", targetWord: "paradox", phonetic: "/ˈpærədɒks/", meaning: "悖论", distractors: ["orthodox", "mailbox", "sandbox"] },
    },
  },
  {
    beeBubble: "哦？小家伙看着倒挺淡定，你的底气究竟从哪儿来？",
    beeBubbleEn: "Oh? You look awfully calm, little challenger—where does that boldness come from?",
    narrationEn: "Mindset: Calm strength built from steady study.",
    chargeMs: 13000,
    levels: {
      primary: { en: "{pet} feels ready and smiles brightly.", zh: "{pet}已经准备好了，露出灿烂的微笑。", cue: "状态 · 一切准备就绪的样子", targetWord: "ready", phonetic: "/ˈredi/", meaning: "准备好的", distractors: ["sleepy", "hungry", "noisy"] },
      ket: { en: "{pet} looks confident because we practiced hard all week.", zh: "{pet}信心满满，因为我们这周练习得很扎实。", cue: "习惯 · 反复操练巩固知识", targetWord: "practice", phonetic: "/ˈpræktɪs/", meaning: "练习", distractors: ["promise", "picture", "present"] },
      middle: { en: "{pet} radiated quiet confidence after steady preparation.", zh: "经过连日扎实准备，{pet}浑身散发着沉稳的自信。", cue: "心态 · 相信自己能做好的信心", targetWord: "confidence", phonetic: "/ˈkɒnfɪdəns/", meaning: "自信", distractors: ["convenience", "difference", "experience"] },
      high: { en: "{pet} exuded poised assurance honed through rigorous study.", zh: "{pet}展现出经由刻苦研习淬炼出的从容笃定。", cue: "名词 · 自信笃定的把握", targetWord: "assurance", phonetic: "/əˈʃʊərəns/", meaning: "自信；把握", distractors: ["insurance", "endurance", "ignorance"] },
    },
  },
  {
    beeBubble: "推开这扇橡木大门之前，猜猜门后是谁在擂台上等你！",
    beeBubbleEn: "Before swinging these oak doors wide, tell me who waits behind them!",
    narrationEn: "Meeting: Stepping through the oak doors to face the stage keeper.",
    chargeMs: 13000,
    levels: {
      primary: { en: "We open the door and meet the kind keeper.", zh: "我们推开门，见到了和蔼的守门人。", cue: "动作 · 把关着的门推开", targetWord: "open", phonetic: "/ˈəʊpən/", meaning: "打开", distractors: ["stop", "wash", "jump"] },
      ket: { en: "Pushing open the door, we spot a cheerful keeper.", zh: "推开大门，我们看见了一位面带笑容的守门人。", cue: "神态 · 开心明朗、充满朝气的", targetWord: "cheerful", phonetic: "/ˈtʃɪəfl/", meaning: "愉快的", distractors: ["careless", "harmful", "sleepy"] },
      middle: { en: "As the oak doors swung open, the keeper awaited on stage.", zh: "橡木大门缓缓敞开，守门人已在舞台上等候。", cue: "动词 · 静静等待某人的到来", targetWord: "await", phonetic: "/əˈweɪt/", meaning: "等候", distractors: ["avoid", "awake", "award"] },
      high: { en: "Beyond the vaulted threshold stood an eccentric scholar.", zh: "拱门门槛之后站着一位古怪又博学的学者。", cue: "形容词 · 性格独特别致的", targetWord: "eccentric", phonetic: "/ɪkˈsentrɪk/", meaning: "古怪奇特的", distractors: ["authentic", "electric", "domestic"] },
    },
  },
  {
    beeBubble: "终极谜题：越走越多、留在身后的是脚步——看你如何破解！",
    beeBubbleEn: "Final brain-teaser: the more you take, the more you leave behind—solve my test!",
    narrationEn: "Finale: Cracking the final puzzle to win the hall.",
    chargeMs: 13000,
    levels: {
      primary: { en: "Together we solve the final test with ease.", zh: "我们齐心协力轻松解开了最后一道题。", cue: "动词 · 找出谜题的正确答案", targetWord: "solve", phonetic: "/sɒlv/", meaning: "解决", distractors: ["sleep", "taste", "climb"] },
      ket: { en: "With bright smiles, we solve the riddle and win the prize.", zh: "带着灿烂笑容，我们解开谜语赢下了奖励。", cue: "动词 · 成功破解难题", targetWord: "solve", phonetic: "/sɒlv/", meaning: "解开", distractors: ["save", "send", "sell"] },
      middle: { en: "Through calm teamwork, we cracked the final riddle in triumph.", zh: "凭借沉着配合，我们凯旋般破解了终极谜题。", cue: "名词 · 取得重大胜利后的凯旋喜悦", targetWord: "triumph", phonetic: "/ˈtraɪʌmf/", meaning: "胜利；凯旋", distractors: ["trouble", "traffic", "treasure"] },
      high: { en: "Our lucid deduction unlocked the clocktower's crowning secret.", zh: "清晰的推理解开了钟楼最核心的秘密。", cue: "形容词 · 逻辑清晰、透彻明了的", targetWord: "lucid", phonetic: "/ˈluːsɪd/", meaning: "清晰明了的", distractors: ["rigid", "vivid", "humid"] },
    },
  },
];

const NAG_BRIDGE_WAVES: Record<"basic" | "advanced", WaveRaw[]> = {
  basic: [
    { id: "n1", nagBubble: "怎么还不写「作业」?!", nagBubbleEn: "Why haven't you finished your studies yet?!", meaningHint: "作业", correctWord: "homework", distractors: ["housework", "network", "firework"], speed: 46 },
    { id: "n2", nagBubble: "「早餐」凉了快吃!", nagBubbleEn: "Your morning meal is getting cold—hurry up!", meaningHint: "早餐", correctWord: "breakfast", distractors: ["blanket", "bracket", "backpack"], speed: 50 },
    { id: "n3", nagBubble: "每天要多「练习」懂吗!", nagBubbleEn: "You must train harder every single day!", meaningHint: "练习", correctWord: "practice", distractors: ["promise", "problem", "present"], speed: 54 },
    { id: "n4", nagBubble: "上课铃响了回「座位」!", nagBubbleEn: "The bell rang—get back to your chair now!", meaningHint: "座位", correctWord: "seat", distractors: ["heat", "meat", "neat"], speed: 58 },
    { id: "n5", nagBubble: "「虽然」累但别偷懒!", nagBubbleEn: "Even though you are tired, never slack off!", meaningHint: "虽然", correctWord: "although", distractors: ["because", "before", "without"], speed: 62 },
    { id: "n6", nagBubble: "记住！对人要「友好」!", nagBubbleEn: "Remember to always act kind toward everyone!", meaningHint: "友好的", correctWord: "friendly", distractors: ["strictly", "lonely", "angrily"], speed: 65 },
  ],
  advanced: [
    { id: "a1", nagBubble: "「尽管」很困也别熬夜!", nagBubbleEn: "Even with sleepy eyes, never stay up too late!", meaningHint: "尽管", correctWord: "despite", distractors: ["besides", "beyond", "except"], speed: 50 },
    { id: "a2", nagBubble: "做题要有「自信」明白吗!", nagBubbleEn: "Believe in yourself when answering every question!", meaningHint: "自信", correctWord: "confidence", distractors: ["convenience", "condition", "conclusion"], speed: 54 },
    { id: "a3", nagBubble: "效率太慢了快「加速」!", nagBubbleEn: "You are way too slow—pick up the speed!", meaningHint: "加速", correctWord: "accelerate", distractors: ["celebrate", "concentrate", "appreciate"], speed: 58 },
    { id: "a4", nagBubble: "听好！别在考场「走神」!", nagBubbleEn: "Listen closely—never lose focus during a test!", meaningHint: "分散注意力", correctWord: "distraction", distractors: ["direction", "instruction", "attraction"], speed: 62 },
    { id: "a5", nagBubble: "遇到突发状况要「立刻」反应!", nagBubbleEn: "React right away without waiting a single second!", meaningHint: "立刻", correctWord: "instantly", distractors: ["patiently", "gradually", "apparently"], speed: 66 },
    { id: "a6", nagBubble: "最后一句！保持「韧性」!", nagBubbleEn: "Final rule—stay tough and bounce right back!", meaningHint: "有韧性的", correctWord: "resilient", distractors: ["reluctant", "relevant", "confident"], speed: 70 },
  ],
};

const YT_TRIBUNAL_WAVES: Record<"basic" | "advanced", WaveRaw[]> = {
  basic: [
    { id: "tb1", nagBubble: "说出你独立的「观点」!", nagBubbleEn: "Speak up and share your personal viewpoint!", meaningHint: "观点", correctWord: "opinion", distractors: ["option", "onion", "office"], speed: 50 },
    { id: "tb2", nagBubble: "没有依据先去「分析」!", nagBubbleEn: "Break the clues down carefully before speaking!", meaningHint: "分析", correctWord: "analyze", distractors: ["apologize", "advertise", "advise"], speed: 54 },
    { id: "tb3", nagBubble: "对方有漏洞，立刻「揭露」!", nagBubbleEn: "Their claim has a flaw—bring it into the light!", meaningHint: "揭露", correctWord: "expose", distractors: ["expect", "explore", "export"], speed: 58 },
    { id: "tb4", nagBubble: "你的核心「论点」是什么?!", nagBubbleEn: "What is your main case on the stand today?!", meaningHint: "论点", correctWord: "argument", distractors: ["agreement", "apartment", "amusement"], speed: 62 },
    { id: "tb5", nagBubble: "拿出关键的「证据」来!", nagBubbleEn: "Present solid proof to back up your words!", meaningHint: "证据", correctWord: "evidence", distractors: ["incident", "audience", "entrance"], speed: 66 },
    { id: "tb6", nagBubble: "语言最终拓宽你的「视野」!", nagBubbleEn: "Language widens how you view the entire world!", meaningHint: "视角；视野", correctWord: "perspective", distractors: ["protective", "detective", "effective"], speed: 70 },
  ],
  advanced: [
    { id: "ta1", nagBubble: "别把主观「臆断」当事实!", nagBubbleEn: "Never treat an unproven guess as solid truth!", meaningHint: "假设；臆断", correctWord: "assumption", distractors: ["consumption", "description", "instruction"], speed: 54 },
    { id: "ta2", nagBubble: "陈词必须「令人信服」!", nagBubbleEn: "Your speech must sound truly convincing!", meaningHint: "令人信服的", correctWord: "compelling", distractors: ["confusing", "competing", "complaining"], speed: 58 },
    { id: "ta3", nagBubble: "面对质疑保持「坚韧」!", nagBubbleEn: "Hold your ground calmly under sharp questioning!", meaningHint: "有韧性的", correctWord: "resilient", distractors: ["reluctant", "relevant", "resident"], speed: 62 },
    { id: "ta4", nagBubble: "辩论起点是独立「探究」!", nagBubbleEn: "Every debate begins with curious investigation!", meaningHint: "探究", correctWord: "inquiry", distractors: ["injury", "industry", "infancy"], speed: 66 },
    { id: "ta5", nagBubble: "让所有线索「汇聚」成真相!", nagBubbleEn: "Let every separate trail meet at the truth!", meaningHint: "汇聚", correctWord: "converge", distractors: ["conserve", "convert", "convince"], speed: 70 },
    { id: "ta6", nagBubble: "终极一问：拓宽人类「视野」!", nagBubbleEn: "Final test: broaden the way we look at life!", meaningHint: "视角；视野", correctWord: "perspective", distractors: ["protective", "detective", "objective"], speed: 74 },
  ],
};

export const CAMPAIGN_STAGES: CampaignStageDef[] = [
  // === 1. 启蒙童话线（fairytale · 3 关）===
  {
    key: "ch1_bee_meadow",
    title: "林间初遇护蜜小嗡",
    subtitle: "第一章 第 1 幕 · 寻回第一页童话书页",
    chapterTag: "启蒙童话 · 第 1 关",
    exclusivityTag: "童话主线",
    ageTiers: ["fairytale"],
    kind: "story",
    npcAnchor: "bee",
    enemyTexture: "monster_bee",
    enemyName: "护蜜小嗡",
    enemySpeaker: "bee",
    enemyHitLines: [
      { zh: "嗡呀！这行英文居然真的点亮了！", en: "Whoa! That English line really lit right up!" },
      { zh: "嗡嗡……好香的星光，好像真是编年史！", en: "Bzz... Such sweet starlight—maybe it is your chronicle!" },
      { zh: "咦，念得好准！我对你有点刮目相看啦！", en: "Ooh, spot on! I'm starting to trust you!" },
    ],
    enemyMissLine: { zh: "嗡哼！才不是这样写，休想糊弄我！", en: "Bzz! Wrong word—you can't fool me!" },
    enemyVictoryLine: { zh: "嗡嗡！现在我彻底相信你啦！", en: "Bzz! Now I completely believe you!" },
    coinReward: 60,
    learningGoal: "结合自然场景语境，掌握森林与情绪描述核心词并补全和好短文",
    challengePoint: "需识别无剧透情景线索，并在后半段独立拼写出缺少字母的目标词",
    grammarFocus: "一般现在时叙述 · 形容词与动作短语搭配",
    grammarCount: 2,
    beats: BEE_MEADOW_BEATS,
  },
  {
    key: "ch1_ft_firefly",
    title: "萤火糖果桥",
    subtitle: "第一章 第 2 幕 · 点亮夜色溪流上的暖光灯笼",
    chapterTag: "启蒙童话 · 第 2 关",
    exclusivityTag: "童话主线",
    ageTiers: ["fairytale"],
    kind: "story",
    npcAnchor: "bee",
    enemyTexture: "spirit_firefly",
    enemyName: "萤火灯守卫",
    enemySpeaker: "bee",
    enemyHitLines: [
      { zh: "哇！灯笼一下子亮起来啦！", en: "Whoa! Every lantern just burst with warm light!" },
      { zh: "嘻嘻，小萤火虫也喜欢你的声音！", en: "Hehe, the fireflies love your starlight words!" },
      { zh: "真棒！夜路越走越明亮了呢！", en: "Lovely! The garden path grows brighter!" },
    ],
    enemyMissLine: { zh: "哎呀不对哦，小灯笼暗了一格！", en: "Oops, wrong spell—the lantern dimmed a bit!" },
    enemyVictoryLine: { zh: "好甜好亮的夜晚，我们和好啦！", en: "What a bright night—let's be friends!" },
    coinReward: 45,
    learningGoal: "掌握夜游花园与礼貌感谢高频词，建立图景与英文句式的联系",
    challengePoint: "区分光线、建筑与情感词的语境含义，并在拼词拍准确补齐辅音组合",
    grammarFocus: "There be 存在句 · 不定式短语 (to meet / begin to)",
    grammarCount: 2,
    beats: FT_FIREFLY_BEATS,
  },
  {
    key: "ch1_nag_bridge",
    title: "石桥反击絮叨怪",
    subtitle: "启蒙终战 · 用同义词弹幕夺回第二页童话书页",
    chapterTag: "启蒙童话 · 终战 BOSS",
    exclusivityTag: "童话 BOSS",
    ageTiers: ["fairytale"],
    kind: "boss",
    npcAnchor: "nag",
    enemyTexture: "monster_nag",
    enemyName: "絮叨怪·阿糊",
    enemySpeaker: "nag",
    enemyHitLines: [
      { zh: "哎哟！我的唠叨弹回来啦！", en: "Ouch! My own chatter bounced right back!" },
      { zh: "停停停，别用英文反击我，头好晕！", en: "Stop, stop, quit countering me—I'm dizzy!" },
      { zh: "哇呀，这句太准了，挡不住啦！", en: "Whoa, direct hit—I can't block that!" },
    ],
    enemyMissLine: { zh: "略略略，打歪啦！", en: "Missed me! Too bad!" },
    enemyVictoryLine: { zh: "呜呜，书页还你，我先撤啦！", en: "Fine, take the page back, I'm out!" },
    bossKey: "boss_nag",
    coinReward: 55,
    learningGoal: "在限时弹幕高压下实现中文释义→英文精确反应，顺便击破个人错词",
    challengePoint: "高速移动气泡 + 形近混淆项干扰，错一词会扣除耐心与心心",
    grammarFocus: "高频祈使句警示 · 同义动词/连词快速匹配",
    grammarCount: 2,
    bossWaves: NAG_BRIDGE_WAVES,
  },

  // === 2. 初中校园时间循环线（campus · 4 关）===
  {
    key: "ch1_cp_clocktower",
    title: "午夜作业钟楼",
    subtitle: "第一幕 · 逃离闹钟封印与早八冲刺",
    chapterTag: "校园循环 · 第 1 关",
    exclusivityTag: "初中主线",
    ageTiers: ["campus"],
    kind: "story",
    npcAnchor: "bee",
    enemyTexture: "spirit_clock",
    enemyName: "拖延时钟蜂",
    enemySpeaker: "bee",
    enemyHitLines: [
      { zh: "嘀嗒！居然被你赶在打铃前救回来了！", en: "Tick-tock! You actually beat the timer!" },
      { zh: "啧，手脚还挺麻利嘛！", en: "Tch, quicker on your feet than I thought!" },
      { zh: "别得意，我的闹钟还会再响的！", en: "Don't celebrate yet—my alarm isn't done!" },
    ],
    enemyMissLine: { zh: "哈哈！动作太慢，被闹钟追上啦！", en: "Haha! Too slow—the alarm caught up to you!" },
    enemyVictoryLine: { zh: "嘀嗒停！算你准时过关啦！", en: "Time's up—fine, you made it on time!" },
    coinReward: 50,
    learningGoal: "掌握校园早八、作业抢救与冲刺动作用词，流畅衔接时间先后句式",
    challengePoint: "敌方蓄力节拍更快，需要分辨形近校园词汇（homework/housework 等）",
    grammarFocus: "转折与让步表达（yet / despite）· 时间状语从句（as / before）",
    grammarFocusByLevel: {
      primary: "一般现在时日常叙述 · 介词短语（beside / under / before）",
      ket: "并列转折连词（yet）· 时间状语从句（as / before）",
      middle: "让步介词 despite · 时间从句 before 引导动作先后",
      high: "高级让步介词 notwithstanding · 分词短语作状语",
    },
    grammarCount: 2,
    beats: CP_CLOCKTOWER_BEATS,
  },
  {
    key: "ch1_cp_hallway",
    title: "走廊宵禁潜行",
    subtitle: "第二幕 · 躲避手电巡逻与值日证核验",
    chapterTag: "校园循环 · 第 2 关",
    exclusivityTag: "初中主线",
    ageTiers: ["campus"],
    kind: "story",
    npcAnchor: "bee",
    enemyTexture: "boss_cat",
    enemyName: "查寝橘猫",
    enemySpeaker: "nag",
    enemyHitLines: [
      { zh: "喵？！居然连值日通行证都能答得头头是道！", en: "Meow?! Your duty-pass explanation actually holds up!" },
      { zh: "耳力不错嘛，手电光都没扫到你！", en: "Sharp instincts—you slipped right past my flashlight!" },
      { zh: "好吧，走廊通行核验通过！", en: "Alright, hallway clearance approved!" },
    ],
    enemyMissLine: { zh: "喵呜！照到你啦，这词可不对！", en: "Caught in the beam! That's the wrong word!" },
    enemyVictoryLine: { zh: "证件齐全，放你去考场门前报到，喵！", en: "Pass verified—head straight to the test hall, meow!" },
    coinReward: 55,
    learningGoal: "掌握校园宵禁、潜行躲避与通行许可词汇，熟练运用时间与目的状语",
    challengePoint: "在快速巡逻节拍下区分 hide/dodge/evade 等近义动作表达",
    grammarFocus: "方式与目的状语（to dodge / to verify）· 倒装与过去进行描述",
    grammarCount: 2,
    beats: CP_HALLWAY_BEATS,
  },
  {
    key: "ch2_cp_riddle",
    title: "钟楼谜语回廊",
    subtitle: "第三幕 · 拆解老校长的隐藏脑筋急转弯",
    chapterTag: "校园循环 · 第 3 关",
    exclusivityTag: "初中主线",
    ageTiers: ["campus"],
    kind: "story",
    npcAnchor: "bee",
    enemyTexture: "spirit_riddle",
    enemyName: "钟楼谜语怪",
    enemySpeaker: "nag",
    enemyHitLines: [
      { zh: "啧啧！这行谜底居然被你猜穿了！", en: "Tch! You actually solved that riddle!" },
      { zh: "哈哈，有点意思！接住我下一道考验！", en: "Haha, clever! Try my next brain-teaser!" },
      { zh: "妙啊！橡木门后的机关响起来了！", en: "Brilliant! The clockwork lock just clicked open!" },
    ],
    enemyMissLine: { zh: "嘻嘻，答错喽，谜面再读一遍吧！", en: "Hehe, wrong guess—read my riddle closer!" },
    enemyVictoryLine: { zh: "好一个聪明的挑战者，考场大门为你开启！", en: "What a sharp mind—the test hall doors are open!" },
    coinReward: 60,
    castBeatCountOverride: 1,
    learningGoal: "拓展谜题推演与心情自信表达，高比例完整拼写巩固长词拼读记忆",
    challengePoint: "连续 4 拍纯拼词（仅第 1 拍识词），考验对核心拼写规律的熟练度",
    grammarFocus: "倒装句（Beside... lay）· 原因状语从句 · 非谓语分词修饰",
    grammarCount: 3,
    beats: CP_RIDDLE_BEATS,
  },
  {
    key: "ch2_cp_proctor",
    title: "毒舌监考官",
    subtitle: "校园终战 · 打破无限月考循环的高能反击战",
    chapterTag: "校园循环 · 终战 BOSS",
    exclusivityTag: "初中 BOSS",
    ageTiers: ["campus"],
    kind: "boss",
    npcAnchor: "nag",
    enemyTexture: "boss_teacher",
    enemyName: "毒舌监考官",
    enemySpeaker: "nag",
    enemyHitLines: [
      { zh: "哼，这次审题倒是挺稳的嘛！", en: "Hmph, surprisingly careful reading this time!" },
      { zh: "不错，干扰陷阱居然没骗到你！", en: "Impressive—you dodged every trap choice!" },
      { zh: "啧，草稿和核对都无懈可击……", en: "Tch, spotless drafting and verification..." },
    ],
    enemyMissLine: { zh: "粗心扣分！再看清题干！", en: "Careless slip! Read the prompt again!" },
    enemyVictoryLine: { zh: "满分通过！早八时间循环彻底解除！", en: "Full marks! The endless exam loop is broken!" },
    bossKey: "boss_proctor",
    coinReward: 65,
    learningGoal: "掌握校园备考、审题核对与薄弱错词快反能力，全面突破中考高频词",
    challengePoint: "快节奏弹幕 + 个人薄弱词优先回流校验，零容错抢分",
    grammarFocus: "考场指令祈使句 · 动词与抽象名词精准对应",
    grammarCount: 2,
    bossWaves: CP_PROCTOR_WAVES,
  },

  // === 3. 高中悬疑法庭推理线（youth · 4 关，含逻辑反驳战）===
  {
    key: "ch1_yt_crime_scene",
    title: "停摆现场勘查",
    subtitle: "档案 01 第 1 幕 · 档案馆取证与拆穿伪造口供",
    chapterTag: "悬案推理 · 第 1 关",
    exclusivityTag: "高中主线",
    ageTiers: ["youth"],
    kind: "story",
    npcAnchor: "bee",
    enemyTexture: "npc_witness",
    enemyName: "档案室证人",
    enemySpeaker: "nag",
    enemyHitLines: [
      { zh: "什么……连门禁断电的时间差都被你看穿了？", en: "What... you caught the three-minute blackout discrepancy?" },
      { zh: "冷静……这件物证确实很棘手。", en: "Easy... that physical exhibit is hard to explain away." },
      { zh: "行吧，暗号档案的线索交给你了！", en: "Fine, take the cipher archive lead." },
    ],
    enemyMissLine: { zh: "证词毫无破绽，你找错重点了！", en: "My account holds up—you missed the real clue!" },
    enemyVictoryLine: { zh: "好吧，那枚加密硬盘指向钟楼暗码长廊！", en: "Alright—that encrypted drive points to the Cipher Gallery!" },
    coinReward: 55,
    learningGoal: "精通现场勘查、证词比对与物证推理词汇，精准把握复杂从句逻辑",
    challengePoint: "高频辨析 discrepancy/alibi/decisive 等高阶推理词汇",
    grammarFocus: "定语从句（that proved decisive）· 非谓语分词 · 被动语态",
    grammarCount: 3,
    beats: YT_CRIME_SCENE_BEATS,
  },
  {
    key: "ch1_yt_cipher",
    title: "钟楼暗码推演",
    subtitle: "档案 01 第 2 幕 · 拆穿停摆钟楼的时间谜局",
    chapterTag: "悬案推理 · 第 2 关",
    exclusivityTag: "高中主线",
    ageTiers: ["youth"],
    kind: "story",
    npcAnchor: "bee",
    enemyTexture: "spirit_cipher",
    enemyName: "暗码守望者",
    enemySpeaker: "nag",
    enemyHitLines: [
      { zh: "唔……居然抓住了这道暗码的关键！", en: "Hmm... you cracked that cipher cleanly!" },
      { zh: "推理毫无破绽，继续下一环！", en: "Air-tight logic. Let's see you handle the next clue!" },
      { zh: "有点本事，这层迷雾被你拨开了！", en: "Impressive—you saw right through the fog!" },
    ],
    enemyMissLine: { zh: "推论有误！再仔细审视线索！", en: "Flawed deduction! Re-examine the clues!" },
    enemyVictoryLine: { zh: "真相无懈可击，控辩席的大门已打开。", en: "Your logic is undeniable. Step up to the tribunal floor." },
    coinReward: 60,
    learningGoal: "精通推理取证、对比分析与逻辑反驳高频词，读懂长难复合从句",
    challengePoint: "大量高阶拼写长词（mysteriously/indispensable）且留白洞数增加",
    grammarFocus: "让步状语从句 · 分词短语作状语 · 方式状语从句",
    grammarCount: 3,
    beats: YT_CIPHER_BEATS,
  },
  {
    key: "ch2_yt_rebuttal",
    title: "控辩交锋·证词破局",
    subtitle: "专属逻辑反驳战 · 在语境对决中拆穿控方谬误",
    chapterTag: "悬案推理 · 第 3 关",
    exclusivityTag: "逻辑反驳战",
    ageTiers: ["youth"],
    kind: "rebuttal",
    npcAnchor: "bee",
    enemyTexture: "boss_examiner",
    enemyName: "控方辩手·维克",
    enemySpeaker: "nag",
    enemyHitLines: [
      { zh: "异议居然成立？！这词选得太毒辣了！", en: "Objection sustained?! That diction cut straight through!" },
      { zh: "好一个逻辑反杀，控方论据动摇了！", en: "Sharp rebuttal—our premise is shaking!" },
      { zh: "证据链无懈可击，算你扳回一局！", en: "Ironclad reasoning—you turned this cross-examination around!" },
    ],
    enemyMissLine: { zh: "驳回！你的反驳词汇并不契合当前语境！", en: "Overruled! That word misses the logical flaw!" },
    enemyVictoryLine: { zh: "控方败服，去直面回声裁决者的终审吧！", en: "Prosecution yields—face the Echo Tribunal's final hearing!" },
    coinReward: 70,
    learningGoal: "掌握高中/FCE 核心辩论动词与逻辑形容词，精准识别形近词语义边界",
    challengePoint: "限时读懂英文论点漏洞，从 4 个高混淆学术词中选出唯一精准反驳词",
    grammarFocus: "主谓逻辑搭配 · 否定前缀形容词 · 学术动词精准辨析",
    grammarCount: 3,
    rebuttalRounds: YT_REBUTTAL_ROUNDS,
  },
  {
    key: "ch2_yt_tribunal",
    title: "星海礼堂裁决战",
    subtitle: "悬案终战 · 在秒表倒计时下正面交锋",
    chapterTag: "悬案推理 · 终极 BOSS",
    exclusivityTag: "高中 BOSS",
    ageTiers: ["youth"],
    kind: "boss",
    npcAnchor: "nag",
    enemyTexture: "spirit_tribunal",
    enemyName: "回声裁决者",
    enemySpeaker: "nag",
    enemyHitLines: [
      { zh: "论点成立……好锋利的回击！", en: "Point sustained... what a sharp counter!" },
      { zh: "证据扎实，本裁决官收回刚才的质疑！", en: "Solid proof—objection overruled!" },
      { zh: "漂亮！礼堂的回声为你而鸣！", en: "Splendid! The tribunal echoes in your favor!" },
    ],
    enemyMissLine: { zh: "立论站不住脚！", en: "Your argument fails!" },
    enemyVictoryLine: { zh: "论据无懈可击，星海法庭认可你的裁决！", en: "Case closed—the Starlight Tribunal honors your victory!" },
    bossKey: "boss_tribunal",
    coinReward: 75,
    learningGoal: "掌握议论文与学术辩论关键抽象词汇，零犹豫完成中英词义闪电对决",
    challengePoint: "高速弹幕压迫与高混淆学术词缀辨析（assumption/compelling 等）",
    grammarFocus: "抽象名词辨析 · 形容词与动词词缀区分 · 议论句式结构",
    grammarCount: 3,
    bossWaves: YT_TRIBUNAL_WAVES,
  },

  // === 4. 雅思与成人环球实战线（global · 4 关，含商业反驳战）===
  {
    key: "ch1_gl_airport",
    title: "国际枢纽·行程应急",
    subtitle: "任务 01 第 1 幕 · 国际转机、海关申报与改签交涉",
    chapterTag: "环球实战 · 第 1 关",
    exclusivityTag: "雅思实战",
    ageTiers: ["global"],
    kind: "story",
    npcAnchor: "bee",
    enemyTexture: "npc_customs",
    enemyName: "海关核验官",
    enemySpeaker: "nag",
    enemyHitLines: [
      { zh: "行程与申报材料清晰无误，通行许可已签发。", en: "Clear paperwork and diplomatic tone—clearance granted." },
      { zh: "沟通非常高效，地勤已优先派送你的行李。", en: "Crisp communication—ground crew expedited your bag." },
      { zh: "改签方案有理有据，手续费已予豁免。", en: "Well-reasoned request—transfer fee waived." },
    ],
    enemyMissLine: { zh: "条款理解有误，请重新核对英文表述！", en: "Misstated term—check your phrasing again!" },
    enemyVictoryLine: { zh: "登机确认完成，欢迎来到海外学术研讨会！", en: "Boarding confirmed—welcome to the international symposium!" },
    coinReward: 65,
    learningGoal: "掌握国际出行、海关申报、行李理赔与航班改签的核心实用与雅思词汇",
    challengePoint: "精准区分 itinerary/expedite/waive 等高阶出行交涉用词",
    grammarFocus: "条件与让步表达（Given the delay）· 正式请求句式",
    grammarCount: 3,
    beats: GL_AIRPORT_BEATS,
  },
  {
    key: "ch1_gl_seminar",
    title: "海外研讨·开题质询",
    subtitle: "任务 01 第 2 幕 · 样本效度、因果辨析与同行评审",
    chapterTag: "环球实战 · 第 2 关",
    exclusivityTag: "雅思实战",
    ageTiers: ["global"],
    kind: "story",
    npcAnchor: "bee",
    enemyTexture: "npc_seminar",
    enemyName: "学术导师·霍尔",
    enemySpeaker: "nag",
    enemyHitLines: [
      { zh: "切入精准，文献空白点出得十分犀利！", en: "Incisive framing—you nailed the literature gap!" },
      { zh: "三角互证站得住脚，效度质疑解除。", en: "Solid triangulation—validity concern resolved." },
      { zh: "能分清相关性与因果边界，确实像成熟学者！", en: "Cleanly separating causation from association—well done!" },
    ],
    enemyMissLine: { zh: "同行评审不会放过这么松散的学术措辞！", en: "Peer reviewers will challenge such loose phrasing!" },
    enemyVictoryLine: { zh: "开题报告全票通过，前往跨国谈判圆桌吧！", en: "Unanimous approval—advance to the executive roundtable!" },
    coinReward: 70,
    learningGoal: "攻克雅思学术阅读与写作核心概念（literature/validity/correlation/unanimous）",
    challengePoint: "高密度学术名词与长难从句，要求精准拼写与语境识别",
    grammarFocus: "学术名词化表达 · 因果与局限性限定从句",
    grammarCount: 3,
    beats: GL_SEMINAR_BEATS,
  },
  {
    key: "ch2_gl_negotiation",
    title: "跨国圆桌·商业反驳战",
    subtitle: "专属逻辑反驳战 · 拆穿短视方案与合规漏洞",
    chapterTag: "环球实战 · 第 3 关",
    exclusivityTag: "逻辑反驳战",
    ageTiers: ["global"],
    kind: "rebuttal",
    npcAnchor: "bee",
    enemyTexture: "boss_teacher",
    enemyName: "谈判代表·克莱尔",
    enemySpeaker: "nag",
    enemyHitLines: [
      { zh: "一针见血！那项削减方案确实适得其反。", en: "Spot on—that budget cut would backfire badly." },
      { zh: "双轨缓释思路很专业，我方愿意重新评估。", en: "Professional risk-mitigation framing—we'll reconsider." },
      { zh: "合规与长期主义无懈可击，你把握住了谈判主动权！", en: "Air-tight compliance logic—you hold the table now!" },
    ],
    enemyMissLine: { zh: "这个词站不住脚，说服不了跨国董事会！", en: "Weak word choice—that won't persuade the board!" },
    enemyVictoryLine: { zh: "圆桌交锋完胜，峰会终审主席正在主厅等你！", en: "Roundtable secured—the Summit Chair awaits your closing case!" },
    coinReward: 75,
    learningGoal: "熟练运用 counterproductive/mitigate/sustainable/transparent/unprecedented 等雅思 7.5+ 核心词",
    challengePoint: "全真实战英文论点 + 近形高混淆词干扰，限时给出唯一精准反驳词",
    grammarFocus: "商业谈判与雅思议论文高阶立场表达",
    grammarCount: 3,
    rebuttalRounds: GL_REBUTTAL_ROUNDS,
  },
  {
    key: "ch2_gl_summit",
    title: "峰会首席评审",
    subtitle: "环球终战 · 国际政策与全球议题闪电交锋",
    chapterTag: "环球实战 · 终极 BOSS",
    exclusivityTag: "雅思 BOSS",
    ageTiers: ["global"],
    kind: "boss",
    npcAnchor: "nag",
    enemyTexture: "boss_examiner",
    enemyName: "峰会首席评审",
    enemySpeaker: "nag",
    enemyHitLines: [
      { zh: "切中要害！多方共识正在迅速凝聚！", en: "Dead on! Delegations are rallying behind that point!" },
      { zh: "韧性与可行性论证充分，首席席位记上一票！", en: "Strong resilience and feasibility case—vote logged!" },
      { zh: "极佳的全球视野，评审团几乎被你说服了！", en: "Remarkable worldwide perspective—panel nearly won over!" },
    ],
    enemyMissLine: { zh: "空泛的表述无法通过终审！", en: "Vague claims fail the final review!" },
    enemyVictoryLine: { zh: "提案全票赞成！跨国峰会使命圆满达成！", en: "Motion carried unanimously—global summit mission complete!" },
    bossKey: "boss_summit",
    coinReward: 85,
    learningGoal: "在高速高压下秒级匹配雅思社会、环境、政策与国际协作核心词",
    challengePoint: "全游戏最高弹幕速度 + 学术形近词干扰",
    grammarFocus: "政策倡议祈使句 · 抽象学术名词闪电映射",
    grammarCount: 3,
    bossWaves: GL_SUMMIT_WAVES,
  },
];

export type StageBriefing = {
  wordCount: number;
  grammarCount: number;
  learningGoal: string;
  challengePoint: string;
  grammarFocus: string;
  difficultyLabel: string;
  modeSummary: string;
};

export function findCampaignStage(stageKey: string): CampaignStageDef | undefined {
  return CAMPAIGN_STAGES.find((s) => s.key === stageKey);
}

export function getStageBriefing(
  stageKey: string,
  courseCode: string,
  ageTier: AgeTier,
): StageBriefing {
  const stage = findCampaignStage(stageKey) ?? CAMPAIGN_STAGES[0];
  const profile = getAgeDifficultyProfile(ageTier);
  const resolvedGrammarFocus =
    stage.grammarFocusByLevel?.[toLevelCode(courseCode)] ?? stage.grammarFocus;
  if (stage.kind === "boss") {
    const tierKey = toBossWaveBand(courseCode);
    const waveCount = stage.bossWaves?.[tierKey]?.length ?? 6;
    return {
      wordCount: waveCount,
      grammarCount: stage.grammarCount,
      learningGoal: stage.learningGoal,
      challengePoint: stage.challengePoint,
      grammarFocus: resolvedGrammarFocus,
      difficultyLabel: profile.difficultyLabel,
      modeSummary: `${waveCount} 波高速弹幕反击`,
    };
  }

  if (stage.kind === "rebuttal") {
    const roundCount = stage.rebuttalRounds?.length ?? 5;
    return {
      wordCount: roundCount,
      grammarCount: stage.grammarCount,
      learningGoal: stage.learningGoal,
      challengePoint: stage.challengePoint,
      grammarFocus: resolvedGrammarFocus,
      difficultyLabel: profile.difficultyLabel,
      modeSummary: `${roundCount} 轮逻辑反驳 · 语境辨析`,
    };
  }

  const totalBeats = stage.beats?.length ?? 5;
  const castCount = Math.min(totalBeats, stage.castBeatCountOverride ?? profile.castBeatCount);
  const spellCount = Math.max(0, totalBeats - castCount);
  return {
    wordCount: totalBeats,
    grammarCount: stage.grammarCount,
    learningGoal: stage.learningGoal,
    challengePoint: stage.challengePoint,
    grammarFocus: resolvedGrammarFocus,
    difficultyLabel: profile.difficultyLabel,
    modeSummary: `${castCount} 识词 + ${spellCount} 拼词`,
  };
}

export function getVictoryHeadline(
  ageTier: AgeTier,
  stars: number,
  kind: "bee" | "nag" | "rebuttal",
): string {
  const profile = AGE_TIER_META[ageTier];
  if (stars >= 3) {
    if (kind === "rebuttal") return "⚡ 逻辑击破，满分完胜！";
    if (kind === "nag") return `${profile.name} · 满星终战胜利！`;
    return profile.victoryHeadline;
  }
  if (stars === 2) {
    if (kind === "rebuttal") return "⚡ 反驳成立，顺利过关！";
    if (kind === "nag") return `${profile.name} · 终战通关！`;
    switch (ageTier) {
      case "fairytale":
        return "书页归位，继续加油！";
      case "campus":
        return "循环打破，顺利通关！";
      case "youth":
        return "证据成立，顺利过关！";
      case "global":
        return "交涉成功，顺利通关！";
    }
  }
  if (kind === "rebuttal") return "⚡ 惊险过关，还能更稳！";
  if (kind === "nag") return `${profile.name} · 惊险过关！`;
  switch (ageTier) {
    case "fairytale":
      return "成功过关，再练会更稳！";
    case "campus":
      return "踩点冲线，险胜过关！";
    case "youth":
      return "勉强结案，再磨更稳！";
    case "global":
      return "惊险过关，还能更从容！";
  }
}

export function computeAuthoritativeBattleSettlement(input: {
  stage: CampaignStageDef;
  cleared: boolean;
  clientStars: number;
  clientScore: number;
  wordResults?: { word: string; correct: boolean }[];
  hearts?: number;
  maxHearts?: number;
  mistakes?: number;
}): {
  cleared: boolean;
  stars: number;
  score: number;
  effectiveMistakes: number;
} {
  const failedFromWords = input.wordResults
    ? input.wordResults.filter((w) => !w.correct).length
    : 0;
  const effectiveMistakes = Math.max(input.mistakes ?? 0, failedFromWords);

  if (!input.cleared) {
    return {
      cleared: false,
      stars: 0,
      score: Math.max(0, Math.min(60, Math.round(input.clientScore))),
      effectiveMistakes,
    };
  }

  const expectedBeats =
    input.stage.kind === "boss"
      ? 6
      : input.stage.kind === "rebuttal"
        ? (input.stage.rebuttalRounds?.length ?? 5)
        : (input.stage.beats?.length ?? 5);

  let maxAllowedStars = 3;
  if (typeof input.hearts === "number") {
    const maxHearts = input.maxHearts ?? 3;
    maxAllowedStars =
      input.hearts === maxHearts && effectiveMistakes === 0
        ? 3
        : input.hearts >= 2
          ? 2
          : 1;
  } else if (effectiveMistakes > 0) {
    maxAllowedStars = effectiveMistakes === 1 ? 2 : 1;
  }

  if (input.wordResults && input.wordResults.length > 0 && input.wordResults.length < expectedBeats) {
    maxAllowedStars = 1;
  }

  const stars = Math.max(1, Math.min(3, input.clientStars, maxAllowedStars));
  const score = Math.max(
    60,
    Math.min(100, Math.round(Math.min(input.clientScore, 100 - effectiveMistakes * 8))),
  );

  return {
    cleared: true,
    stars,
    score,
    effectiveMistakes,
  };
}

export function getCampaignStagesForTier(ageTier: AgeTier): CampaignStageDef[] {
  return CAMPAIGN_STAGES.filter((s) => s.ageTiers.includes(ageTier));
}

export type CampaignStageState = {
  stage: CampaignStageDef;
  index: number;
  stars: number;
  cleared: boolean;
  unlocked: boolean;
  isCurrent: boolean;
};

export type CampaignProgressSummary = {
  ageTier: AgeTier;
  stages: CampaignStageState[];
  clearedCount: number;
  totalCount: number;
  currentStage: CampaignStageDef | null;
  allCleared: boolean;
};

export function computeCampaignProgress(
  ageTier: AgeTier,
  clearedStarsByKey: Record<string, number>,
): CampaignProgressSummary {
  const tierStages = getCampaignStagesForTier(ageTier);
  let currentStage: CampaignStageDef | null = null;
  let clearedCount = 0;

  const states: CampaignStageState[] = tierStages.map((stage, idx) => {
    const stars = clearedStarsByKey[stage.key] ?? 0;
    const cleared = stars > 0;
    if (cleared) clearedCount += 1;

    const prevCleared = idx === 0 || (clearedStarsByKey[tierStages[idx - 1].key] ?? 0) > 0;
    const unlocked = idx === 0 || cleared || prevCleared;
    const isCurrent = unlocked && !cleared && currentStage === null;
    if (isCurrent) currentStage = stage;

    return { stage, index: idx, stars, cleared, unlocked, isCurrent };
  });

  return {
    ageTier,
    stages: states,
    clearedCount,
    totalCount: tierStages.length,
    currentStage,
    allCleared: tierStages.length > 0 && clearedCount === tierStages.length,
  };
}

export function deterministicOrder<T>(items: T[], salt: number, keyFn: (item: T) => string): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const code = keyFn(arr[i]).charCodeAt(0) || 65;
    const j = (i * 5 + salt + code) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const DECOY_LETTERS = "etaoinshrdlcumwfgypbvkjxqz".split("");

export function computeSpellHoles(word: string): number[] {
  const len = word.length;
  if (len <= 3) return [len - 1];
  if (len <= 5) {
    return [1, len - 2 === 1 ? len - 1 : len - 2];
  }
  const i1 = 1;
  const i2 = Math.max(2, Math.floor(len * 0.45));
  const i3 = Math.max(i2 + 1, len - 2);
  return Array.from(new Set([i1, i2, Math.min(len - 1, i3)])).sort((a, b) => a - b);
}

export function buildSpellTiles(word: string, holes: number[], salt: number): SpellTile[] {
  const missing = holes.map((idx) => word[idx].toLowerCase());
  const decoys: string[] = [];
  for (let k = 0; k < DECOY_LETTERS.length && decoys.length < 3; k++) {
    const ch = DECOY_LETTERS[(k * 7 + salt) % DECOY_LETTERS.length];
    if (!missing.includes(ch) && !decoys.includes(ch)) {
      decoys.push(ch);
    }
  }
  const ordered = deterministicOrder([...missing, ...decoys], salt + 3, (c) => c);
  return ordered.map((ch, id) => ({ id, ch }));
}

export function getStoryStageBeats(
  stageKey: string,
  courseCode: string,
  ageTier: AgeTier,
  petName: string,
): BeeStoryBeat[] {
  const stage = findCampaignStage(stageKey) ?? CAMPAIGN_STAGES[0];
  const rawBeats = stage.beats ?? BEE_MEADOW_BEATS;
  const lvl = toLevelCode(courseCode);
  const noPressure = isNoPressureCourse(courseCode);
  const castCount = noPressure
    ? rawBeats.length
    : (stage.castBeatCountOverride ?? getAgeDifficultyProfile(ageTier).castBeatCount);

  return rawBeats.map((raw, idx) => {
    const picked = raw.levels[lvl];
    const mode: BeeBeatMode = idx < castCount ? "cast" : "spell";
    const spellHoles = mode === "spell" ? computeSpellHoles(picked.targetWord) : [];
    const spellTiles =
      mode === "spell"
        ? buildSpellTiles(picked.targetWord, spellHoles, idx + lvl.length + stage.key.length)
        : [];
    return {
      beatIndex: idx,
      mode,
      beeBubble: raw.beeBubble.replaceAll("{pet}", petName),
      beeBubbleEn: raw.beeBubbleEn.replaceAll("{pet}", petName),
      cue: picked.cue,
      cueEn: raw.narrationEn,
      chargeMs: raw.chargeMs,
      en: picked.en.replaceAll("{pet}", petName),
      zh: picked.zh.replaceAll("{pet}", petName),
      targetWord: picked.targetWord,
      phonetic: picked.phonetic,
      meaning: picked.meaning,
      orbs: deterministicOrder(
        [picked.targetWord, ...picked.distractors],
        idx + lvl.length,
        (w) => w,
      ),
      spellHoles,
      spellTiles,
    };
  });
}

const FALLBACK_DISTRACTORS = [
  "forest",
  "garden",
  "lantern",
  "window",
  "bridge",
  "pillow",
  "gentle",
  "courage",
];

export function buildBossStageWaves(
  stageKey: string,
  courseCode: string,
  ageTier: AgeTier,
  weakWords?: WeakWordSeed[],
  opts?: { maxWeakWaves?: number },
): NagWave[] {
  const stage = findCampaignStage(stageKey);
  const bank = stage?.bossWaves ?? NAG_BRIDGE_WAVES;
  const bandKey = toBossWaveBand(courseCode);
  const speedMult = getAgeDifficultyProfile(ageTier).nagSpeedMult;

  const baseWaves: NagWave[] = bank[bandKey].map((w, idx) => ({
    id: w.id,
    nagBubble: w.nagBubble,
    nagBubbleEn: w.nagBubbleEn,
    meaningHint: w.meaningHint,
    correctWord: w.correctWord,
    options: deterministicOrder([w.correctWord, ...w.distractors], idx * 3 + 1, (s) => s),
    speed: Math.round(w.speed * speedMult),
  }));

  if (!weakWords || weakWords.length === 0) return baseWaves;

  const seen = new Set<string>();
  const weakWaves: NagWave[] = [];
  const weakCap = Math.max(1, Math.min(6, opts?.maxWeakWaves ?? 3));

  for (let i = 0; i < weakWords.length && weakWaves.length < weakCap; i++) {
    const w = weakWords[i];
    const cleanWord = w.word.trim();
    const key = cleanWord.toLowerCase();
    if (!cleanWord || seen.has(key)) continue;
    seen.add(key);

    const distractorPool: string[] = [];
    for (const d of w.distractors ?? []) {
      const cd = d.trim();
      if (
        cd &&
        cd.toLowerCase() !== key &&
        !distractorPool.some((x) => x.toLowerCase() === cd.toLowerCase())
      ) {
        distractorPool.push(cd);
      }
      if (distractorPool.length === 3) break;
    }
    for (const fb of FALLBACK_DISTRACTORS) {
      if (distractorPool.length === 3) break;
      if (
        fb.toLowerCase() !== key &&
        !distractorPool.some((x) => x.toLowerCase() === fb.toLowerCase())
      ) {
        distractorPool.push(fb);
      }
    }

    const meaning = w.meaning.trim() || cleanWord;
    weakWaves.push({
      id: `weak_${i}_${key}`,
      nagBubble: `上次答错的「${meaning}」还记得吗?!`,
      nagBubbleEn: `Remember that tricky word meaning "${meaning}" from earlier?!`,
      meaningHint: meaning,
      correctWord: cleanWord,
      options: deterministicOrder([cleanWord, ...distractorPool.slice(0, 3)], i * 5 + 2, (s) => s),
      speed: Math.round((44 + i * 4) * speedMult),
    });
  }

  const combined = [...weakWaves];
  for (const bw of baseWaves) {
    if (combined.length >= 6) break;
    if (!seen.has(bw.correctWord.toLowerCase())) {
      seen.add(bw.correctWord.toLowerCase());
      combined.push(bw);
    }
  }
  return combined;
}

export function getRebuttalStageRounds(
  stageKey: string,
  courseCode: string,
  ageTier: AgeTier,
  petName: string,
): RebuttalRound[] {
  const stage = findCampaignStage(stageKey);
  const rawRounds = stage?.rebuttalRounds ?? YT_REBUTTAL_ROUNDS;
  const speedMult = getAgeDifficultyProfile(ageTier).nagSpeedMult;

  return rawRounds.map((raw, idx) => ({
    roundIndex: idx,
    id: raw.id,
    tag: raw.tag,
    opponentBubble: raw.opponentBubble.replaceAll("{pet}", petName),
    opponentBubbleEn: raw.opponentBubbleEn.replaceAll("{pet}", petName),
    claimEn: raw.claimEn,
    claimZh: raw.claimZh,
    flawHint: raw.flawHint,
    counterEn: raw.counterEn,
    counterZh: raw.counterZh,
    targetWord: raw.targetWord,
    phonetic: raw.phonetic,
    meaning: raw.meaning,
    verdictZh: raw.verdictZh,
    options: deterministicOrder(
      [raw.targetWord, ...raw.distractors],
      idx * 7 + courseCode.length + stageKey.length,
      (s) => s,
    ),
    timeLimitMs: Math.max(12000, Math.round(raw.timeLimitMs / Math.max(0.85, speedMult * 0.92))),
  }));
}

export type StageStoryLine = {
  en: string;
  zh: string;
  targetWord: string;
  phonetic: string;
  meaning: string;
};

export function getStageStoryLines(
  stageKey: string,
  courseCode: string,
  petName: string,
): StageStoryLine[] {
  const stage = findCampaignStage(stageKey);
  if (!stage) return [];
  if (stage.kind === "rebuttal" && stage.rebuttalRounds) {
    return stage.rebuttalRounds.map((r) => ({
      en: r.counterEn,
      zh: r.counterZh,
      targetWord: r.targetWord,
      phonetic: r.phonetic,
      meaning: r.meaning,
    }));
  }
  if (!stage.beats) return [];
  const lvl = toLevelCode(courseCode);
  return stage.beats.map((raw) => {
    const picked = raw.levels[lvl];
    return {
      en: picked.en.replaceAll("{pet}", petName),
      zh: picked.zh.replaceAll("{pet}", petName),
      targetWord: picked.targetWord,
      phonetic: picked.phonetic,
      meaning: picked.meaning,
    };
  });
}

export type NodeProgressRowLike = {
  nodeKey: string;
  courseCode: string;
  stars: number;
};

/** 按 courseCode 聚合各课程已通关节点星级，确保切换课程时主线进度互不污染 */
export function groupClearedStarsByCourse(
  rows: NodeProgressRowLike[],
): Record<string, Record<string, number>> {
  const byCourse: Record<string, Record<string, number>> = {};
  for (const row of rows) {
    if (!row.courseCode || !row.nodeKey || row.stars <= 0) continue;
    if (!byCourse[row.courseCode]) byCourse[row.courseCode] = {};
    byCourse[row.courseCode][row.nodeKey] = Math.max(
      byCourse[row.courseCode][row.nodeKey] ?? 0,
      row.stars,
    );
  }
  return byCourse;
}

export function getClearedStarsForCourse(
  rows: NodeProgressRowLike[],
  courseCode: string,
): Record<string, number> {
  return groupClearedStarsByCourse(rows)[courseCode] ?? {};
}

export function countOtherCourseClears(
  rows: NodeProgressRowLike[],
  activeCourseCode: string,
): number {
  const seen = new Set<string>();
  for (const row of rows) {
    if (row.courseCode && row.courseCode !== activeCourseCode && row.stars > 0) {
      seen.add(`${row.courseCode}:${row.nodeKey}`);
    }
  }
  return seen.size;
}

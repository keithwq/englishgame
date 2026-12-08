import { TODDLER_WORDS, TODDLER_GRAMMAR } from "./seed-toddler";
import { TRANSITION_WORDS, TRANSITION_GRAMMAR } from "./seed-transition";
import { OXFORD_WORDS, OXFORD_GRAMMAR } from "./seed-oxford";
import { NCE_WORDS, NCE_GRAMMAR } from "./seed-nce";
import { IELTS_GRAMMAR } from "./seed-ielts";
import { PRIMARY_GRAMMAR } from "./seed-primary";
import { MIDDLE_GRAMMAR } from "./seed-middle";
import { HIGH_GRAMMAR } from "./seed-high";
import { KET_GRAMMAR } from "./seed-ket";
import { PET_GRAMMAR } from "./seed-pet";
import { FCE_GRAMMAR } from "./seed-fce";

export type SeedWord = {
  text: string;
  meaning: string;
  phonetic?: string;
  example?: string;
  exampleMeaning?: string;
  topic?: string;
  frequency?: number;
};

export type SeedGrammar = {
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
};

export type SeedCourse = {
  language: "en";
  code: "toddler" | "primary" | "transition" | "middle" | "high" | "ket" | "pet" | "oxford" | "fce" | "nce" | "ielts";
  title: string;
  description: string;
  icon: string;
  sortOrder: number;
  /** 词数据源：优先读 wordFile（JSON），否则走 words 硬编码数组 */
  wordFile?: string;
  words?: SeedWord[];
  grammar: SeedGrammar[];
};

export const SEED_COURSES: SeedCourse[] = [
  {
    language: "en",
    code: "toddler",
    title: "3-6岁启蒙英语",
    description: "幼儿英语入门 150 词，覆盖问候、数字、颜色、水果、动物、家人、身体等启蒙话题，适合亲子英语学习。",
    icon: "🧸",
    sortOrder: 0,
    words: TODDLER_WORDS,
    grammar: TODDLER_GRAMMAR
  },
  {
    language: "en",
    code: "primary",
    title: "小学英语",
    description: "小学阶段课标核心词 ~1000 词（endict xiaoxue 词库），覆盖 be 动词、人称代词、单复数、介词等入门语法。",
    icon: "🧩",
    sortOrder: 1,
    wordFile: "data/words/primary.json",
    grammar: PRIMARY_GRAMMAR
  },
  {
    language: "en",
    code: "transition",
    title: "小升初衔接",
    description: "小学→初中过渡核心词 292 词，填补 gap，衔接中考高频词汇与语法。",
    icon: "🔀",
    sortOrder: 2,
    words: TRANSITION_WORDS,
    grammar: TRANSITION_GRAMMAR
  },
  {
    language: "en",
    code: "middle",
    title: "初中英语（中考）",
    description: "中考课标核心词 ~2000 词（endict chuzhong 词库），覆盖一般现在/过去/将来/现在完成时态、宾语从句、比较级与情态动词等必考考点。",
    icon: "📗",
    sortOrder: 3,
    wordFile: "data/words/middle.json",
    grammar: MIDDLE_GRAMMAR
  },
  {
    language: "en",
    code: "high",
    title: "高中英语（高考）",
    description: "高考考纲核心词 ~3800 词，覆盖虚拟语气、定语从句、倒装句、强调句与非谓语动词等重难点语法。",
    icon: "📕",
    sortOrder: 4,
    wordFile: "data/words/high.json",
    grammar: HIGH_GRAMMAR
  },
  {
    language: "en",
    code: "ket",
    title: "剑桥 KET（A2）",
    description: "剑桥官方 KET/A2 Key 词汇表 ~1000 词，覆盖家庭/学校/食物/动物/旅行/天气等话题，含 A2 常考语法。",
    icon: "🏅",
    sortOrder: 5,
    wordFile: "data/words/ket.json",
    grammar: KET_GRAMMAR
  },
  {
    language: "en",
    code: "pet",
    title: "剑桥 PET（B1）",
    description: "剑桥官方 PET/B1 Preliminary 词汇表 ~1700 词，偏学术与抽象话题，覆盖学校工作、健康生活、教育职场等 B1 考试高频。",
    icon: "🎖️",
    sortOrder: 6,
    wordFile: "data/words/pet.json",
    grammar: PET_GRAMMAR
  },
  {
    language: "en",
    code: "fce",
    title: "剑桥 FCE（B2）",
    description: "剑桥官方 FCE/B2 First 词汇表 ~1300 词，偏学术推理与抽象思维，覆盖社会/科技/环境/经济等 B2 高频话题。",
    icon: "🏆",
    sortOrder: 7,
    wordFile: "data/words/fce.json",
    grammar: FCE_GRAMMAR
  },
  {
    language: "en",
    code: "oxford",
    title: "牛津树主题词",
    description: "牛津阅读树分级阅读高频词 300 词，涵盖故事场景（形容词/动词/地点/人物），适合阅读启蒙。",
    icon: "📚",
    sortOrder: 8,
    words: OXFORD_WORDS,
    grammar: OXFORD_GRAMMAR
  },
  {
    language: "en",
    code: "nce",
    title: "新概念英语",
    description: "经典新概念英语 1-2 册核心高频词 300 词，覆盖私人对话、旅行、故事、日常生活等经典场景。",
    icon: "📖",
    sortOrder: 9,
    words: NCE_WORDS,
    grammar: NCE_GRAMMAR
  },
  {
    language: "en",
    code: "ielts",
    title: "雅思核心词汇",
    description: "雅思核心考纲词 ~2900 词，覆盖学术教育/环境生态/科技创新/经济商业/健康医疗/社会治理/文化传媒/城市交通等常考话题。",
    icon: "✈️",
    sortOrder: 10,
    wordFile: "data/words/ielts.json",
    grammar: IELTS_GRAMMAR
  },
];

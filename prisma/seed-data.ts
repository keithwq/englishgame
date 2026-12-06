import { PRIMARY_WORDS, PRIMARY_GRAMMAR } from "./seed-primary";
import { MIDDLE_WORDS, MIDDLE_GRAMMAR } from "./seed-middle";
import { HIGH_GRAMMAR } from "./seed-high";
import { TODDLER_WORDS, TODDLER_GRAMMAR } from "./seed-toddler";
import { TRANSITION_WORDS, TRANSITION_GRAMMAR } from "./seed-transition";
import { OXFORD_WORDS, OXFORD_GRAMMAR } from "./seed-oxford";
import { PET_WORDS, PET_GRAMMAR } from "./seed-pet";
import { KET_WORDS, KET_GRAMMAR } from "./seed-ket";
import { FCE_WORDS, FCE_GRAMMAR } from "./seed-fce";
import { NCE_WORDS, NCE_GRAMMAR } from "./seed-nce";
import { IELTS_WORDS, IELTS_GRAMMAR } from "./seed-ielts";

export type SeedWord = {
  text: string;
  meaning: string;
  phonetic?: string;
  example?: string;
  exampleMeaning?: string;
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
    description: "小学阶段基础英语词汇 300 词，覆盖 be 动词、人称代词、单复数、介词等入门语法。",
    icon: "🧩",
    sortOrder: 1,
    words: PRIMARY_WORDS,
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
    description: "中考核心词汇 500 词，覆盖一般现在/过去/将来/现在完成时态、宾语从句、比较级与情态动词等必考考点。",
    icon: "📗",
    sortOrder: 3,
    words: MIDDLE_WORDS,
    grammar: MIDDLE_GRAMMAR
  },
  {
    language: "en",
    code: "high",
    title: "高中英语（高考）",
    description: "高考考纲核心词 ~3500 词（高频动词/名词/形容词全覆盖），覆盖虚拟语气、定语从句、倒装句、强调句与非谓语动词等重难点语法。",
    icon: "📕",
    sortOrder: 4,
    wordFile: "data/words/high.json",
    grammar: HIGH_GRAMMAR
  },
  {
    language: "en",
    code: "ket",
    title: "剑桥 KET（A2）",
    description: "剑桥少儿英语 KET 级核心词汇 297 词，覆盖家庭/学校/食物/动物/旅行/天气等话题，含 A2 常考语法。",
    icon: "🏅",
    sortOrder: 5,
    words: KET_WORDS,
    grammar: KET_GRAMMAR
  },
  {
    language: "en",
    code: "pet",
    title: "剑桥 PET（B1）",
    description: "剑桥 PET 级核心词汇 300 词，偏学术与抽象话题，覆盖学校工作、健康生活、教育职场等 B1 考试高频。",
    icon: "🎖️",
    sortOrder: 6,
    words: PET_WORDS,
    grammar: PET_GRAMMAR
  },
  {
    language: "en",
    code: "fce",
    title: "剑桥 FCE（B2）",
    description: "剑桥 FCE First 级核心词汇 300 词，偏学术推理与抽象思维，覆盖社会/科技/环境/经济等 B2 高频话题。",
    icon: "🏆",
    sortOrder: 7,
    words: FCE_WORDS,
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
    description: "雅思留学高频词 250 词，偏学术写作与社会议题，覆盖教育/环境/科技/商业/健康五大常考话题。",
    icon: "✈️",
    sortOrder: 10,
    words: IELTS_WORDS,
    grammar: IELTS_GRAMMAR
  },
];

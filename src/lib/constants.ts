export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "语宠闯关";

export const LANGUAGES = [
  { code: "en", name: "英语", flag: "🇬🇧" },
  { code: "ja", name: "日语", flag: "🇯🇵" },
  { code: "ko", name: "韩语", flag: "🇰🇷" },
] as const;
export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export const WORD_QUESTION_TYPES = [
  { key: "choose_meaning", label: "看词选义", icon: "🔤" },
  { key: "choose_word", label: "看意选词", icon: "🧩" },
  { key: "listen", label: "听音辨词", icon: "🎧" },
] as const;
export type WordQuestionType = (typeof WORD_QUESTION_TYPES)[number]["key"];

export const SESSION_TYPES = ["word", "grammar", "speaking", "listening"] as const;
export type SessionType = (typeof SESSION_TYPES)[number];

export const PET_SPECIES = [
  { key: "fox", emoji: "🦊", name: "炽尾灵狐" },
  { key: "dragon", emoji: "🐲", name: "星鳞萌龙" },
  { key: "cat", emoji: "🐱", name: "雾影星猫" },
  { key: "owl", emoji: "🦉", name: "齿轮猫头鹰" },
  { key: "unicorn", emoji: "🦄", name: "云朵独角兽" },
  { key: "celestial", emoji: "🐉", name: "星界圣龙" },
  { key: "panda", emoji: "🐼", name: "熊猫" },
  { key: "rabbit", emoji: "🐰", name: "小兔" },
] as const;

// 每轮默认词数（仿照刘晓燕行动 5/10/15）
export const ROUND_SIZE_OPTIONS = [5, 10, 15] as const;

// 答题评分（FSRS Rating）：1 Again / 2 Hard / 3 Good / 4 Easy
export const FSRS_RATING = { AGAIN: 1, HARD: 2, GOOD: 3, EASY: 4 } as const;

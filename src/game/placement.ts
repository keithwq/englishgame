// 纯领域层：1 分钟趣味定级测试与「游戏 × 教材等级」元数据映射

export const ALL_COURSE_CODES = [
  "toddler",
  "primary",
  "transition",
  "middle",
  "high",
  "ket",
  "pet",
  "fce",
  "oxford",
  "nce",
  "ielts",
] as const;

export type CourseCodeKey = (typeof ALL_COURSE_CODES)[number];

export type PlacementQuestion = {
  id: string;
  tier: 1 | 2 | 3 | 4;
  weight: number;
  prompt: string;
  hint: string;
  options: string[];
  answer: number;
};

export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    id: "q1",
    tier: 1,
    weight: 1,
    prompt: "小语灵看见桌上有一个红红的 \"apple\"，它是什么？",
    hint: "小学基础热身",
    options: ["香蕉", "苹果", "书本", "书包"],
    answer: 1,
  },
  {
    id: "q2",
    tier: 1,
    weight: 1,
    prompt: "补全句子：\"I ___ happy today.\"",
    hint: "基础人称与 be 动词",
    options: ["am", "is", "are", "be"],
    answer: 0,
  },
  {
    id: "q3",
    tier: 2,
    weight: 2,
    prompt: "在午夜学园里发现一块牌子：\"library\"，这里最可能有什么？",
    hint: "KET 常见校园词",
    options: ["一排排图书", "汉堡和薯条", "游泳池", "摩天轮"],
    answer: 0,
  },
  {
    id: "q4",
    tier: 2,
    weight: 2,
    prompt: "选出最通顺的回答：\"Would you like some juice?\"",
    hint: "KET 日常对话",
    options: ["Yes, please.", "I am ten.", "On Monday.", "By bus."],
    answer: 0,
  },
  {
    id: "q5",
    tier: 3,
    weight: 3,
    prompt: "选出正确填入句子的词：\"He ___ to the forest yesterday.\"",
    hint: "初中常见过去时",
    options: ["go", "goes", "went", "going"],
    answer: 2,
  },
  {
    id: "q6",
    tier: 4,
    weight: 4,
    prompt: "古碑上刻着 \"preserve\"，这个词最接近的意思是？",
    hint: "高中进阶词汇",
    options: ["破坏与丢弃", "保护与保存", "假装没看见", "匆忙逃跑"],
    answer: 1,
  },
];

export function placementStageTitle(tier: 1 | 2 | 3 | 4): string {
  switch (tier) {
    case 1:
      return "热身小问";
    case 2:
      return "进阶小测";
    case 3:
      return "语境挑战";
    case 4:
      return "高阶挑战";
  }
}

export type PlacementRecommendation = {
  courseCode: CourseCodeKey;
  score: number;
  total: number;
  levelLabel: string;
  summary: string;
};

export function recommendCourseCode(answers: number[]): PlacementRecommendation {
  let score = 0;
  let total = 0;
  let tier1CorrectCount = 0;
  let tier4Correct = false;
  let tier3Correct = false;

  PLACEMENT_QUESTIONS.forEach((q, idx) => {
    total += q.weight;
    const hit = answers[idx] === q.answer;
    if (hit) {
      score += q.weight;
      if (q.tier === 1) tier1CorrectCount += 1;
      if (q.tier === 4) tier4Correct = true;
      if (q.tier === 3) tier3Correct = true;
    }
  });

  if (score >= 11 && tier4Correct) {
    return {
      courseCode: "high",
      score,
      total,
      levelLabel: "高中 · 高考进阶",
      summary: "词汇和语境判断很扎实，直接挑战高阶冒险剧本最过瘾！",
    };
  }
  if (score >= 7 && (tier3Correct || tier4Correct)) {
    return {
      courseCode: "middle",
      score,
      total,
      levelLabel: "初中 · 中考冲刺",
      summary: "基础句型与时态已经稳了，推荐进入初中等级的主线闯关！",
    };
  }
  if (score >= 4) {
    return {
      courseCode: "ket",
      score,
      total,
      levelLabel: "剑桥 KET · 精做冒险",
      summary: "已经具备日常词汇基础，最适合体验全 8 章剧情大冒险！",
    };
  }
  if (tier1CorrectCount < 2 && score <= 2) {
    return {
      courseCode: "toddler",
      score,
      total,
      levelLabel: "3-6岁 · 童话启蒙",
      summary: "从听音选词与童话绘本轻松起步，全程无倒计时压力，开心迈出英语第一步！",
    };
  }
  return {
    courseCode: "primary",
    score,
    total,
    levelLabel: "小学启蒙",
    summary: "从最轻松的生活词汇和短句起步，和语灵一起稳稳攒金币！",
  };
}

export const COURSE_ADVENTURE_META: Record<
  CourseCodeKey,
  {
    badge: string;
    adventureTitle: string;
    tagline: string;
    recommendedFor: string;
  }
> = {
  toddler: {
    badge: "3-6岁启蒙",
    adventureTitle: "童话萤火起步",
    tagline: "亲子听读与生活基础词，温和慢节奏开启第一场语灵冒险",
    recommendedFor: "3-6岁 / 学龄前",
  },
  primary: {
    badge: "小学启蒙",
    adventureTitle: "迷雾草甸奇遇",
    tagline: "小学课标核心词汇，轻快拼词、听音闯关稳稳打基础",
    recommendedFor: "小学 1-4 年级",
  },
  transition: {
    badge: "小升初衔接",
    adventureTitle: "晨光石桥跨越",
    tagline: "补齐小学到初中高频衔接词与过渡语法，平滑迈入初中闯关",
    recommendedFor: "小学 5-6 年级 / 小升初",
  },
  middle: {
    badge: "初中 · 中考",
    adventureTitle: "回响峡谷远征",
    tagline: "注入初中高频词与核心语法，边刷副本边攻克中考重难点",
    recommendedFor: "初一至初三 / 中考",
  },
  high: {
    badge: "高中 · 高考",
    adventureTitle: "苍穹圣殿试炼",
    tagline: "高考考纲核心词义辨析与长难句挑战，适合高年级进阶玩家",
    recommendedFor: "高一至高三 / 高考",
  },
  ket: {
    badge: "剑桥 KET",
    adventureTitle: "遗忘雾大冒险",
    tagline: "剑桥 A2 核心话题词汇，搭配奇幻主线副本巩固日常交际",
    recommendedFor: "小学高年级 / 剑桥 A2",
  },
  pet: {
    badge: "剑桥 PET",
    adventureTitle: "星夜钟楼试炼",
    tagline: "剑桥 B1 进阶词汇与抽象表达，应对校园生活与思辨阅读",
    recommendedFor: "初中生 / 剑桥 B1",
  },
  fce: {
    badge: "剑桥 FCE",
    adventureTitle: "星海礼堂推演",
    tagline: "剑桥 B2 高阶学术与推理词汇，攻克复杂语境与精读表达",
    recommendedFor: "高中进阶 / 剑桥 B2",
  },
  oxford: {
    badge: "牛津树阅读",
    adventureTitle: "绘本奇境漫游",
    tagline: "牛津阅读树故事高频词，在童话场景里培养自然阅读语感",
    recommendedFor: "绘本启蒙 / 分级阅读",
  },
  nce: {
    badge: "新概念英语",
    adventureTitle: "经典对话长廊",
    tagline: "新概念 1-2 册核心实用词句，夯实经典日常对话与基础语法",
    recommendedFor: "小初通用 / 经典教材",
  },
  ielts: {
    badge: "雅思核心",
    adventureTitle: "星穹学术远征",
    tagline: "雅思学术写作与社会议题高频词，直击高阶思辨与留学备考",
    recommendedFor: "高中 / 雅思备考",
  },
};

export const SHORT_LEVEL_LABEL: Record<CourseCodeKey, string> = {
  toddler: "启蒙",
  primary: "小学",
  transition: "小升初",
  middle: "中考",
  high: "高考",
  ket: "KET",
  pet: "PET",
  fce: "FCE",
  oxford: "牛津树",
  nce: "新概念",
  ielts: "雅思",
};

export function shortLevelLabel(code: string): string {
  return SHORT_LEVEL_LABEL[code as CourseCodeKey] ?? code.toUpperCase().slice(0, 4);
}

export function adventureMetaFor(code: string) {
  return (
    COURSE_ADVENTURE_META[code as CourseCodeKey] ?? {
      badge: code.toUpperCase(),
      adventureTitle: `${code} 冒险篇章`,
      tagline: "挂载专属词汇与试炼副本",
      recommendedFor: "全阶段",
    }
  );
}

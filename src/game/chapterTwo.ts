// 第二章动态专题微关卡领域层（无 React / Phaser / Prisma 依赖）
// 基于当前教材全量词库（严禁 250-300 词截断）与显式/语境专题动态生成可玩微关卡

import type { AgeTier, BeeStoryBeat } from "./campaign";
import {
  buildDailyTrialBeats,
  computeTrialSettlement,
  selectTrialWordSeeds,
  type TrialProgressEntry,
  type TrialWordCandidate,
} from "./dailyTrial";

export const CHAPTER_TWO_NODE_PREFIX = "ch2_topic_";

export function isChapterTwoTopicNode(nodeKey: string): boolean {
  return /^ch2_topic_[a-z0-9_-]{2,40}$/.test(nodeKey);
}

export type ChapterTwoWordCandidate = TrialWordCandidate & {
  topic?: string | null;
};

export type ChapterTwoTopicUnit = {
  nodeKey: string;
  topicSlug: string;
  title: string;
  subtitle: string;
  badge: string;
  wordCount: number;
  unlocked: boolean;
  cleared: boolean;
  stars: number;
  sampleWords: string[];
};

type ThematicBucket = {
  slug: string;
  title: string;
  subtitle: string;
  badge: string;
  pattern: RegExp;
};

const THEMATIC_BUCKETS: ThematicBucket[] = [
  {
    slug: "academic",
    title: "学术与思辨",
    subtitle: "研究方法、逻辑论证与课堂学术词汇",
    badge: "学术专题",
    pattern:
      /学术|研究|实验|理论|分析|证据|论文|科学|数据|逻辑|概念|教育|考试|知识|课程|学院|教授|假设|推理|结论|学科|报告|验证|定义|原理|science|study|research|theory|exam|school|academic|evidence/i,
  },
  {
    slug: "society",
    title: "社会与治理",
    subtitle: "制度规则、公共议题、历史与文化视角",
    badge: "社会专题",
    pattern:
      /社会|法律|政府|经济|政策|权利|责任|文化|历史|媒体|公众|社区|制度|安全|和平|犯罪|规则|市民|国家|世界|新闻|公平|道德|传统|society|law|policy|culture|history|government|public/i,
  },
  {
    slug: "tech_nature",
    title: "科技与生态",
    subtitle: "自然环境、气候能源与现代工程技术",
    badge: "生态科技",
    pattern:
      /科技|技术|电脑|网络|环境|自然|生态|气候|能源|动物|植物|地球|宇宙|天气|森林|海洋|河流|空气|材料|机械|工具|电子|系统|机器|数字|nature|climate|tech|animal|plant|forest|energy|weather/i,
  },
  {
    slug: "travel_work",
    title: "职场与出行",
    subtitle: "商业沟通、机场交通与全球生活场景",
    badge: "实景应用",
    pattern:
      /工作|公司|商业|市场|行业|旅行|旅游|机场|交通|酒店|贸易|项目|职业|会议|金融|价格|消费|产品|服务|商店|银行|车|船|飞机|城市|travel|airport|work|business|market|hotel|shop|office/i,
  },
  {
    slug: "people_mind",
    title: "人物与情感",
    subtitle: "情绪态度、人际沟通与身心健康表达",
    badge: "人文沟通",
    pattern:
      /情感|心理|朋友|家庭|家人|父母|性格|态度|沟通|关系|健康|身体|医生|感受|快乐|开心|担心|勇敢|礼貌|帮助|喜欢|爱|梦想|希望|心情|friend|family|health|happy|feel|people|heart/i,
  },
];

const FALLBACK_BUCKET = {
  slug: "daily_core",
  title: "核心高频精选",
  subtitle: "教材高频通用骨干词汇 · FSRS 智能轮换",
  badge: "核心骨干",
};

function stableTopicSlug(rawTopic: string): string {
  const ascii = rawTopic
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (ascii.length >= 2) {
    return ascii.slice(0, 32);
  }
  // 针对纯中文 topic 生成确定性短哈希（如 t_a1b2c3）
  let hash = 2166136261;
  for (let i = 0; i < rawTopic.length; i++) {
    hash ^= rawTopic.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `t_${(hash >>> 0).toString(36).slice(0, 8)}`;
}

function classifyUntaggedWord(word: ChapterTwoWordCandidate): {
  slug: string;
  title: string;
  subtitle: string;
  badge: string;
} {
  const haystack = `${word.meaning ?? ""} ${word.example ?? ""}`;
  for (const bucket of THEMATIC_BUCKETS) {
    if (bucket.pattern.test(haystack)) {
      return {
        slug: bucket.slug,
        title: bucket.title,
        subtitle: bucket.subtitle,
        badge: bucket.badge,
      };
    }
  }
  return FALLBACK_BUCKET;
}

function hasExplicitTopics(words: ChapterTwoWordCandidate[]): boolean {
  if (words.length === 0) return false;
  let tagged = 0;
  for (const w of words) {
    if (w.topic && w.topic.trim().length > 0) tagged += 1;
  }
  return tagged >= Math.max(4, Math.floor(words.length * 0.1));
}

function groupWordsByTopic(words: ChapterTwoWordCandidate[]): Map<
  string,
  {
    slug: string;
    title: string;
    subtitle: string;
    badge: string;
    words: ChapterTwoWordCandidate[];
  }
> {
  const deduped = new Map<string, ChapterTwoWordCandidate>();
  for (const w of words) {
    const clean = w.text.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!deduped.has(key)) {
      deduped.set(key, { ...w, text: clean });
    }
  }
  const uniqueWords = Array.from(deduped.values());
  const useExplicit = hasExplicitTopics(uniqueWords);
  const groups = new Map<
    string,
    {
      slug: string;
      title: string;
      subtitle: string;
      badge: string;
      words: ChapterTwoWordCandidate[];
    }
  >();

  for (const w of uniqueWords) {
    let meta: { slug: string; title: string; subtitle: string; badge: string };
    if (useExplicit && w.topic && w.topic.trim().length > 0) {
      const title = w.topic.trim();
      meta = {
        slug: stableTopicSlug(title),
        title,
        subtitle: "教材原纲专题词汇 · FSRS 智能抽词",
        badge: "教材专题",
      };
    } else if (useExplicit) {
      meta = FALLBACK_BUCKET;
    } else {
      meta = classifyUntaggedWord(w);
    }

    const existing = groups.get(meta.slug);
    if (existing) {
      existing.words.push(w);
    } else {
      groups.set(meta.slug, {
        ...meta,
        words: [w],
      });
    }
  }

  return groups;
}

export function buildChapterTwoUnits(params: {
  courseCode: string;
  ageTier: AgeTier;
  words: ChapterTwoWordCandidate[];
  clearedStars: Record<string, number>;
  chapter1Cleared: boolean;
}): ChapterTwoTopicUnit[] {
  const { words, clearedStars, chapter1Cleared } = params;
  const groups = groupWordsByTopic(words);

  const units: ChapterTwoTopicUnit[] = Array.from(groups.values())
    .filter((g) => g.words.length > 0)
    .map((g) => {
      const nodeKey = `${CHAPTER_TWO_NODE_PREFIX}${g.slug}`;
      const stars = Math.max(0, Math.min(3, clearedStars[nodeKey] ?? 0));
      const sortedSample = [...g.words]
        .sort((a, b) => (a.frequency ?? 9999) - (b.frequency ?? 9999))
        .slice(0, 4)
        .map((w) => w.text);
      return {
        nodeKey,
        topicSlug: g.slug,
        title: g.title,
        subtitle: g.subtitle,
        badge: g.badge,
        wordCount: g.words.length,
        unlocked: chapter1Cleared,
        cleared: stars > 0,
        stars,
        sampleWords: sortedSample,
      };
    });

  // 按词量降序稳定排列，确保大专题靠前且顺序确定
  units.sort((a, b) => b.wordCount - a.wordCount || a.topicSlug.localeCompare(b.topicSlug));
  return units;
}

export function selectChapterTwoUnitWords(
  words: ChapterTwoWordCandidate[],
  topicSlug: string,
): ChapterTwoWordCandidate[] {
  const groups = groupWordsByTopic(words);
  return groups.get(topicSlug)?.words ?? [];
}

export function buildChapterTwoBeats(params: {
  topicSlug: string;
  words: ChapterTwoWordCandidate[];
  progress: TrialProgressEntry[];
  ageTier: AgeTier;
  courseCode: string;
  petName: string;
  seed?: number;
  limit?: number;
}): BeeStoryBeat[] {
  const { topicSlug, words, progress, ageTier, courseCode, petName } = params;
  const seed = Math.abs(Math.floor(params.seed ?? Date.now()));
  const limit = Math.max(4, Math.min(8, params.limit ?? 6));

  const topicWords = selectChapterTwoUnitWords(words, topicSlug);
  const sourcePool = topicWords.length >= 4 ? topicWords : words;
  const seeds = selectTrialWordSeeds(sourcePool, progress, {
    limit: Math.min(limit, sourcePool.length),
    seed,
  });

  const distractorPool = sourcePool
    .map((w) => w.text.trim())
    .filter((t) => Boolean(t) && !t.includes(" "));
  const fallbackPool = words
    .map((w) => w.text.trim())
    .filter((t) => Boolean(t) && !t.includes(" "));

  return buildDailyTrialBeats({
    courseCode,
    ageTier,
    petName,
    seeds,
    distractorPool: distractorPool.length >= 4 ? distractorPool : fallbackPool,
    seed,
  });
}

export function computeChapterTwoSettlement(input: {
  cleared: boolean;
  clientStars: number;
  clientScore: number;
  wordResults?: { word: string; correct: boolean }[];
  hearts?: number;
  maxHearts?: number;
  mistakes?: number;
  totalBeats?: number;
}) {
  const base = computeTrialSettlement(input);
  if (!base.cleared) {
    return {
      ...base,
      xpEarned: 10,
      petXpEarned: 8,
    };
  }
  return {
    ...base,
    coinsEarned: 25 + base.stars * 8,
    xpEarned: 25 + base.stars * 8,
    petXpEarned: 22,
  };
}

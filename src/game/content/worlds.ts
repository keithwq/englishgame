import type { BossGimmick, MinigameKey } from "../types";

export type StageDef = { minigame: MinigameKey; enemyKey: string; wordCount: number };
export type ChapterDef = {
  title: string;
  hook: string;
  topics: { name: string; count: number }[];
  boss: { name: string; gimmick: BossGimmick; enemyKey: string };
  stages: StageDef[];
};
export type WorldDef = { courseCode: string; title: string; chapters: ChapterDef[] };

export const KET_WORD_TOTAL = 297;

const s = (minigame: MinigameKey, enemyKey: string, wordCount: number): StageDef => ({ minigame, enemyKey, wordCount });

export const KET_WORLD: WorldDef = {
  courseCode: "ket",
  title: "遗忘雾 · KET 大陆",
  chapters: [
    {
      title: "午夜学园",
      hook: "你溜进午夜的校园：课桌长出了腿，黑板吞掉了名字，同学一个个变成粉笔人。",
      topics: [{ name: "家庭与朋友", count: 14 }, { name: "学校", count: 14 }],
      boss: { name: "无面校长", gimmick: "erase", enemyKey: "shadowlord" },
      stages: [s("spell", "confusling", 10), s("jigsaw", "hastewasp", 8), s("fill", "ironhide", 10)],
    },
    {
      title: "暴食厨房",
      hook: "食堂怪兽化了：汉堡长出獠牙，辣椒喷火，菜单上的菜会吃人。",
      topics: [{ name: "食物与饮料", count: 30 }],
      boss: { name: "暴食巨厨", gimmick: "devour", enemyKey: "shadowlord" },
      stages: [s("snake", "hastewasp", 10), s("feed", "mistling", 10), s("whack", "confusling", 10)],
    },
    {
      title: "颠倒镇",
      hook: "重力坏了：早上倒着走，刷牙引发地震，洗澡掀起海啸，全镇困在颠倒的日常里。",
      topics: [{ name: "日常活动", count: 28 }],
      boss: { name: "颠倒镇长", gimmick: "shuffle", enemyKey: "shadowlord" },
      stages: [s("memory", "mistling", 6), s("anagram", "confusling", 10), s("treasure", "hastewasp", 12)],
    },
    {
      title: "折叠迷城",
      hook: "街道像折纸一样折叠：转过街角就回到原点，地铁开进了怪兽的肚子。",
      topics: [{ name: "地点与旅行", count: 39 }],
      boss: { name: "迷宫巨像", gimmick: "fold", enemyKey: "shadowlord" },
      stages: [s("flight", "hastewasp", 10), s("domino", "mistling", 10), s("bubbles", "confusling", 9), s("chain", "ironhide", 10)],
    },
    {
      title: "风暴兽原",
      hook: "天气被驯成了猎兽：雷云追着人跑，龙卷风里住着巨兽，动物被闪电控制。",
      topics: [{ name: "动物", count: 18 }, { name: "天气与自然", count: 17 }],
      boss: { name: "雷暴兽王", gimmick: "thunder", enemyKey: "shadowlord" },
      stages: [s("earRun", "hastewasp", 9), s("letterRain", "confusling", 9), s("towerDefense", "ironhide", 8), s("match", "mistling", 9)],
    },
    {
      title: "空甲城堡",
      hook: "空铠甲在走廊巡逻，骑士的灵魂被锁在甲胄里，只有说出身体的名字才能解放他们。",
      topics: [{ name: "身体与健康", count: 19 }, { name: "衣着", count: 14 }],
      boss: { name: "缚甲骑士王", gimmick: "armor", enemyKey: "shadowlord" },
      stages: [s("crush", "ironhide", 11), s("minecart", "confusling", 11), s("echoMaze", "mistling", 11)],
    },
    {
      title: "褪色乐园",
      hook: "游乐场偷走了全世界的颜色：旋转木马是灰的，棉花糖是灰的，连笑声也是灰的。",
      topics: [{ name: "爱好与娱乐", count: 18 }, { name: "颜色与描述", count: 34 }],
      boss: { name: "灰白小丑", gimmick: "fade", enemyKey: "shadowlord" },
      stages: [
        s("flash", "confusling", 10), s("fishing", "mistling", 10), s("maze", "hastewasp", 10),
        s("snowball", "ironhide", 10), s("river", "confusling", 12),
      ],
    },
    {
      title: "永夜钟楼",
      hook: "时间停在零点：太阳不再升起，动词被冻结，人们连“跑”和“跳”都做不到。终章决战。",
      topics: [{ name: "时间与数字", count: 16 }, { name: "常见动词", count: 36 }],
      boss: { name: "遗忘魔王", gimmick: "zero", enemyKey: "shadowlord" },
      stages: [
        s("wheel", "confusling", 10), s("breakout", "ironhide", 10), s("spot", "hastewasp", 10),
        s("sentenceRain", "confusling", 10), s("dictation", "mistling", 12),
      ],
    },
  ],
};

export function templateWorld(courseCode: string, wordTotal: number): WorldDef {
  const half = Math.ceil(wordTotal / 2);
  const parts = [half, wordTotal - half];
  return {
    courseCode,
    title: `${courseCode} 大陆`,
    chapters: parts.map((total, i) => {
      const a = Math.ceil(total / 3);
      const b = Math.floor(total / 3);
      const c = total - a - b;
      return {
        title: i === 0 ? "迷雾草甸" : "回响山谷",
        hook: "遗忘雾漫过草甸，词语在风里碎裂。你踏进了这片大陆。",
        topics: [{ name: "基础词汇", count: total }],
        boss: { name: i === 0 ? "雾影守卫" : "回声巨像", gimmick: "erase" as BossGimmick, enemyKey: "shadowlord" },
        stages: [s("spell", "confusling", a), s("jigsaw", "hastewasp", b), s("fill", "ironhide", c)],
      };
    }),
  };
}

export function worldForCourse(code: string): WorldDef | null {
  if (code === "ket") return KET_WORLD;
  return null;
}
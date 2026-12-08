import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildChapterTwoBeats,
  buildChapterTwoUnits,
  CHAPTER_TWO_NODE_PREFIX,
  computeChapterTwoSettlement,
  isChapterTwoTopicNode,
  type ChapterTwoWordCandidate,
} from "./chapterTwo";

test("isChapterTwoTopicNode 精确校验第二章动态专题节点键名", () => {
  assert.equal(CHAPTER_TWO_NODE_PREFIX, "ch2_topic_");
  assert.equal(isChapterTwoTopicNode("ch2_topic_academic"), true);
  assert.equal(isChapterTwoTopicNode("ch2_topic_tech_nature"), true);
  assert.equal(isChapterTwoTopicNode("ch2_topic_t01"), true);
  assert.equal(isChapterTwoTopicNode("ch1_bee_meadow"), false);
  assert.equal(isChapterTwoTopicNode("daily_trial"), false);
  assert.equal(isChapterTwoTopicNode("ch2_topic_"), false);
  assert.equal(isChapterTwoTopicNode("ch2_topic_bad/slash"), false);
});

test("buildChapterTwoUnits 支持显式 Word.topic 分组并保留全量词库无 250-300 上限", () => {
  const explicitWords: ChapterTwoWordCandidate[] = [
    ...Array.from({ length: 180 }, (_, i) => ({
      id: `sci_${i}`,
      text: `science${i}`,
      meaning: `n. 科学词汇${i}`,
      phonetic: `/s${i}/`,
      topic: "Science & Tech",
      frequency: i + 1,
    })),
    ...Array.from({ length: 220 }, (_, i) => ({
      id: `trv_${i}`,
      text: `travel${i}`,
      meaning: `n. 旅行词汇${i}`,
      phonetic: `/t${i}/`,
      topic: "Travel & Transport",
      frequency: i + 200,
    })),
    ...Array.from({ length: 160 }, (_, i) => ({
      id: `sch_${i}`,
      text: `school${i}`,
      meaning: `n. 校园词汇${i}`,
      phonetic: `/c${i}/`,
      topic: "School Life",
      frequency: i + 500,
    })),
  ];

  const lockedUnits = buildChapterTwoUnits({
    courseCode: "ket",
    ageTier: "campus",
    words: explicitWords,
    clearedStars: {},
    chapter1Cleared: false,
  });

  assert.equal(lockedUnits.length, 3);
  assert.equal(
    lockedUnits.reduce((sum, u) => sum + u.wordCount, 0),
    560,
    "全量 560 词必须完整分配，不可被截断在 250-300",
  );
  assert.ok(lockedUnits.every((u) => !u.unlocked && u.stars === 0));
  assert.ok(lockedUnits.every((u) => isChapterTwoTopicNode(u.nodeKey)));

  const firstKey = lockedUnits[0]!.nodeKey;
  const unlockedUnits = buildChapterTwoUnits({
    courseCode: "ket",
    ageTier: "campus",
    words: explicitWords,
    clearedStars: { [firstKey]: 3 },
    chapter1Cleared: true,
  });

  assert.ok(unlockedUnits.every((u) => u.unlocked));
  const clearedUnit = unlockedUnits.find((u) => u.nodeKey === firstKey);
  assert.equal(clearedUnit?.cleared, true);
  assert.equal(clearedUnit?.stars, 3);
});

test("buildChapterTwoUnits 对无显式 topic 的全量词库确定性归类为多专题且覆盖 100% 词条", () => {
  const words: ChapterTwoWordCandidate[] = [
    ...Array.from({ length: 120 }, (_, i) => ({
      id: `a_${i}`,
      text: `theory${i}`,
      meaning: `n. 学术研究理论${i}`,
      phonetic: `/a${i}/`,
      topic: null,
      frequency: i + 1,
    })),
    ...Array.from({ length: 120 }, (_, i) => ({
      id: `s_${i}`,
      text: `policy${i}`,
      meaning: `n. 社会政策法律${i}`,
      phonetic: `/s${i}/`,
      topic: null,
      frequency: i + 121,
    })),
    ...Array.from({ length: 120 }, (_, i) => ({
      id: `e_${i}`,
      text: `climate${i}`,
      meaning: `n. 环境气候科技${i}`,
      phonetic: `/e${i}/`,
      topic: null,
      frequency: i + 241,
    })),
    ...Array.from({ length: 120 }, (_, i) => ({
      id: `w_${i}`,
      text: `market${i}`,
      meaning: `n. 职场商业机场${i}`,
      phonetic: `/w${i}/`,
      topic: null,
      frequency: i + 361,
    })),
    ...Array.from({ length: 120 }, (_, i) => ({
      id: `c_${i}`,
      text: `general${i}`,
      meaning: `adj. 普通核心词${i}`,
      phonetic: `/c${i}/`,
      topic: null,
      frequency: i + 481,
    })),
  ];

  const units = buildChapterTwoUnits({
    courseCode: "ielts",
    ageTier: "global",
    words,
    clearedStars: {},
    chapter1Cleared: true,
  });

  assert.ok(units.length >= 4, "无显式 topic 词库应自动生成多个专题微关卡");
  assert.equal(
    units.reduce((sum, u) => sum + u.wordCount, 0),
    600,
    "600 词应 100% 归入专题，零截断",
  );
});

test("buildChapterTwoBeats 按专题切片抽词并继承高龄同义替换/听写与低龄无压规则", () => {
  const words: ChapterTwoWordCandidate[] = [
    { id: "1", text: "mitigate", meaning: "v. 减轻；缓和", phonetic: "/ˈmɪtɪɡeɪt/", topic: "Academic Core", frequency: 1 },
    { id: "2", text: "hypothesis", meaning: "n. 假设；假说", phonetic: "/haɪˈpɒθəsɪs/", topic: "Academic Core", frequency: 2 },
    { id: "3", text: "evidence", meaning: "n. 证据", phonetic: "/ˈevɪdəns/", topic: "Academic Core", frequency: 3 },
    { id: "4", text: "consensus", meaning: "n. 共识", phonetic: "/kənˈsensəs/", topic: "Academic Core", frequency: 4 },
    { id: "5", text: "scrutiny", meaning: "n. 审查", phonetic: "/ˈskruːtəni/", topic: "Academic Core", frequency: 5 },
    { id: "6", text: "coherent", meaning: "adj. 连贯的", phonetic: "/kəʊˈhɪərənt/", topic: "Academic Core", frequency: 6 },
    { id: "7", text: "airport", meaning: "n. 机场", phonetic: "/ˈeəpɔːt/", topic: "Travel", frequency: 7 },
    { id: "8", text: "luggage", meaning: "n. 行李", phonetic: "/ˈlʌɡɪdʒ/", topic: "Travel", frequency: 8 },
  ];

  const units = buildChapterTwoUnits({
    courseCode: "ielts",
    ageTier: "global",
    words,
    clearedStars: {},
    chapter1Cleared: true,
  });
  const academicUnit = units.find((u) => u.title === "Academic Core");
  assert.ok(academicUnit);

  const ieltsBeats = buildChapterTwoBeats({
    topicSlug: academicUnit.topicSlug,
    words,
    progress: [],
    ageTier: "global",
    courseCode: "ielts",
    petName: "Lumi",
    seed: 17,
  });

  assert.equal(ieltsBeats.length, 6);
  assert.ok(ieltsBeats.every((b) => b.targetWord !== "airport" && b.targetWord !== "luggage"));
  assert.ok(ieltsBeats.some((b) => b.challengeType === "paraphrase"));
  assert.ok(ieltsBeats.some((b) => b.challengeType === "dictation"));

  const toddlerBeats = buildChapterTwoBeats({
    topicSlug: academicUnit.topicSlug,
    words,
    progress: [],
    ageTier: "fairytale",
    courseCode: "toddler",
    petName: "Lumi",
    seed: 17,
  });
  assert.ok(toddlerBeats.every((b) => b.mode === "cast"));
});

test("computeChapterTwoSettlement 权威校验星级并计算第二章奖励", () => {
  const win3 = computeChapterTwoSettlement({
    cleared: true,
    clientStars: 3,
    clientScore: 100,
    hearts: 3,
    maxHearts: 3,
    mistakes: 0,
    totalBeats: 6,
    wordResults: Array.from({ length: 6 }, (_, i) => ({ word: `w${i}`, correct: true })),
  });
  assert.equal(win3.cleared, true);
  assert.equal(win3.stars, 3);
  assert.ok(win3.coinsEarned >= 40);

  const lose = computeChapterTwoSettlement({
    cleared: false,
    clientStars: 3,
    clientScore: 20,
    hearts: 0,
    maxHearts: 3,
    mistakes: 3,
    totalBeats: 6,
    wordResults: [],
  });
  assert.equal(lose.cleared, false);
  assert.equal(lose.stars, 0);
  assert.equal(lose.coinsEarned, 0);
});

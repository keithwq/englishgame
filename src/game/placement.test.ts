import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ALL_COURSE_CODES,
  COURSE_ADVENTURE_META,
  PLACEMENT_QUESTIONS,
  adventureMetaFor,
  placementStageTitle,
  recommendCourseCode,
  shortLevelLabel,
} from "./placement";

test("定级题共 6 题，tier1 未全对且总分 <= 2 推荐 toddler，tier1 全对推荐 primary", () => {
  assert.equal(PLACEMENT_QUESTIONS.length, 6);
  const allWrong = recommendCourseCode([-1, -1, -1, -1, -1, -1]);
  assert.equal(allWrong.courseCode, "toddler");
  assert.ok(allWrong.levelLabel.includes("3-6岁"));

  const oneTier1 = recommendCourseCode([PLACEMENT_QUESTIONS[0].answer, -1, -1, -1, -1, -1]);
  assert.equal(oneTier1.courseCode, "toddler");

  const onlyOneTier2 = recommendCourseCode([-1, -1, PLACEMENT_QUESTIONS[2].answer, -1, -1, -1]);
  assert.equal(onlyOneTier2.courseCode, "toddler");

  const bothTier1 = recommendCourseCode([
    PLACEMENT_QUESTIONS[0].answer,
    PLACEMENT_QUESTIONS[1].answer,
    -1,
    -1,
    -1,
    -1,
  ]);
  assert.equal(bothTier1.courseCode, "primary");

  const scoreThree = recommendCourseCode([
    PLACEMENT_QUESTIONS[0].answer,
    -1,
    PLACEMENT_QUESTIONS[2].answer,
    -1,
    -1,
    -1,
  ]);
  assert.equal(scoreThree.courseCode, "primary");
});

test("仅答对基础与 KET 题推荐 ket", () => {
  const answers = PLACEMENT_QUESTIONS.map((q) => (q.tier <= 2 ? q.answer : -1));
  const res = recommendCourseCode(answers);
  assert.equal(res.courseCode, "ket");
});

test("答对初中题但高阶题未对推荐 middle", () => {
  const answers = PLACEMENT_QUESTIONS.map((q) => (q.tier <= 3 ? q.answer : -1));
  const res = recommendCourseCode(answers);
  assert.equal(res.courseCode, "middle");
});

test("全部答对推荐 high", () => {
  const answers = PLACEMENT_QUESTIONS.map((q) => q.answer);
  const res = recommendCourseCode(answers);
  assert.equal(res.courseCode, "high");
});

test("全部 11 门课程均有完整中文冒险元数据且不触发兜底文案", () => {
  assert.equal(ALL_COURSE_CODES.length, 11);
  for (const code of ALL_COURSE_CODES) {
    const meta = COURSE_ADVENTURE_META[code];
    assert.ok(meta, `${code} 应存在于 COURSE_ADVENTURE_META`);
    const resolved = adventureMetaFor(code);
    assert.deepEqual(resolved, meta);
    assert.ok(resolved.badge.length > 0 && resolved.badge !== code.toUpperCase());
    assert.ok(resolved.adventureTitle.length > 0 && resolved.adventureTitle !== `${code} 冒险篇章`);
    assert.ok(resolved.tagline.length > 0 && resolved.tagline !== "挂载专属词汇与试炼副本");
    assert.ok(resolved.recommendedFor.length > 0 && resolved.recommendedFor !== "全阶段");
  }
});

test("shortLevelLabel 为全部 11 门课程提供规范短标签而不截断英文", () => {
  const expected: Record<string, string> = {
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
  for (const code of ALL_COURSE_CODES) {
    assert.equal(shortLevelLabel(code), expected[code]);
  }
  assert.equal(shortLevelLabel("unknown_code"), "UNKN");
});

test("定级第 6 题文案准确指代单词且各难度档位标题递增", () => {
  const q6 = PLACEMENT_QUESTIONS[5];
  assert.ok(q6.prompt.includes("这个词"));
  assert.equal(q6.prompt.includes("这句话"), false);
  assert.equal(placementStageTitle(1), "热身小问");
  assert.equal(placementStageTitle(2), "进阶小测");
  assert.equal(placementStageTitle(3), "语境挑战");
  assert.equal(placementStageTitle(4), "高阶挑战");
});

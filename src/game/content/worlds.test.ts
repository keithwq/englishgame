import { test } from "node:test";
import assert from "node:assert/strict";
import { KET_WORLD, KET_WORD_TOTAL, templateWorld } from "./worlds";
import { MINIGAME_DEFS } from "./minigames";

test("KET 共 8 章，30 个普通关 + 每章 1 个 BOSS", () => {
  assert.equal(KET_WORLD.chapters.length, 8);
  const stages = KET_WORLD.chapters.flatMap((c) => c.stages);
  assert.equal(stages.length, 30);
  for (const c of KET_WORLD.chapters) {
    assert.ok(c.boss.name.length > 0);
    assert.ok(c.hook.length >= 10);
  }
});

test("30 个普通关玩法互不重复", () => {
  const keys = KET_WORLD.chapters.flatMap((c) => c.stages.map((s) => s.minigame));
  assert.equal(keys.length, 30);
  assert.equal(new Set(keys).size, 30);
});

test("每关玩法都在目录中，词数 6-12", () => {
  for (const c of KET_WORLD.chapters) {
    for (const s of c.stages) {
      assert.ok(MINIGAME_DEFS[s.minigame]);
      assert.ok(s.wordCount >= 6 && s.wordCount <= 12, `${s.minigame}:${s.wordCount}`);
    }
  }
});

test("话题词数之和 = 关卡词数之和 = 章词数；全书 297 词", () => {
  let total = 0;
  for (const c of KET_WORLD.chapters) {
    const topicsSum = c.topics.reduce((n, t) => n + t.count, 0);
    const stageSum = c.stages.reduce((n, s) => n + s.wordCount, 0);
    assert.equal(topicsSum, stageSum, c.title);
    total += topicsSum;
  }
  assert.equal(total, KET_WORD_TOTAL);
  assert.equal(KET_WORD_TOTAL, 297);
});

test("章节话题名称与顺序锁定（seed 顺序切词依赖）", () => {
  const expected = [
    [["家庭与朋友", 14], ["学校", 14]],
    [["食物与饮料", 30]],
    [["日常活动", 28]],
    [["地点与旅行", 39]],
    [["动物", 18], ["天气与自然", 17]],
    [["身体与健康", 19], ["衣着", 14]],
    [["爱好与娱乐", 18], ["颜色与描述", 34]],
    [["时间与数字", 16], ["常见动词", 36]],
  ];
  assert.deepEqual(
    KET_WORLD.chapters.map((c) => c.topics.map((t) => [t.name, t.count])),
    expected,
  );
});

test("模板世界：2 章，每章 3 关 + BOSS，词数守恒", () => {
  const w = templateWorld("primary", 55);
  assert.equal(w.chapters.length, 2);
  const sum = w.chapters.flatMap((c) => c.stages).reduce((n, s) => n + s.wordCount, 0);
  assert.equal(sum, 55);
  for (const c of w.chapters) assert.equal(c.stages.length, 3);
});
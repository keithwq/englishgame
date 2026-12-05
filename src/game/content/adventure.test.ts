import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ADVENTURE_WORLDS,
  BOSS_CATALOG,
  computeMapNodeStates,
  getBossQuestionsForCourse,
  getStoryLinesForCourse,
  resolveAgeTier,
} from "./adventure";

test("三档分龄默认映射与手动微调生效", () => {
  assert.equal(resolveAgeTier("primary", "auto"), "fairytale");
  assert.equal(resolveAgeTier("ket", "auto"), "campus");
  assert.equal(resolveAgeTier("middle", "auto"), "campus");
  assert.equal(resolveAgeTier("high", "auto"), "youth");
  assert.equal(resolveAgeTier("ket", "fairytale"), "fairytale");
  assert.equal(resolveAgeTier("primary", "campus"), "campus");
});

test("同一剧情节点在不同教材等级下产出不同难度英文句子并插值语灵名", () => {
  const primaryLines = getStoryLinesForCourse("ft_bee_story", "primary", "团团");
  const middleLines = getStoryLinesForCourse("ft_bee_story", "middle", "团团");
  assert.equal(primaryLines.length, 5);
  assert.equal(middleLines.length, 5);
  assert.ok(primaryLines[0].en.includes("团团"));
  assert.notEqual(primaryLines[0].en, middleLines[0].en);
});

test("5 位生活化 BOSS 均有基础与进阶考题且与三张地图匹配", () => {
  for (const bossKey of Object.keys(BOSS_CATALOG)) {
    const basic = getBossQuestionsForCourse(bossKey, "ket");
    const adv = getBossQuestionsForCourse(bossKey, "high");
    assert.ok(basic.length >= 5, `${bossKey} 基础题不足 5 题`);
    assert.ok(adv.length >= 5, `${bossKey} 进阶题不足 5 题`);
  }
  assert.ok(ADVENTURE_WORLDS.fairytale.nodes.length >= 6);
  assert.ok(ADVENTURE_WORLDS.campus.nodes.length >= 9);
  assert.ok(ADVENTURE_WORLDS.youth.nodes.length >= 6);
});

test("区域踢馆打败 BOSS 后自动解锁整区并推进至下一区", () => {
  const world = ADVENTURE_WORLDS.campus;
  const cleared = new Map<string, number>([["cp_boss_cat", 3]]);
  const states = computeMapNodeStates(world, cleared);
  assert.equal(states.get("cp_boss_cat")?.cleared, true);
  assert.equal(states.get("cp_milktea_story")?.unlocked, true);
  assert.equal(states.get("cp_milktea_story")?.isCurrent, true);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getBeeStoryBeats,
  getChapter1Cutscene,
  getNagWaves,
  getQuestObjective,
  resolveStoryStage,
  type CutsceneId,
} from "./phaserData";

test("小蜜蜂 5 幕情景互动按不同教材等级产出对应词句且含 4 颗不重复法球", () => {
  const primary = getBeeStoryBeats("primary", "阿狸");
  const high = getBeeStoryBeats("high", "阿狸");
  assert.equal(primary.length, 5);
  assert.equal(high.length, 5);
  assert.ok(primary[0].en.includes("阿狸"));
  assert.notEqual(primary[0].targetWord, high[0].targetWord);
  for (const b of primary) {
    assert.equal(b.orbs.length, 4);
    assert.ok(b.orbs.includes(b.targetWord));
  }
});

test("反向唠叨弹幕战生成 6 波词弹且基础/进阶难度区分明确", () => {
  const basic = getNagWaves("ket");
  const adv = getNagWaves("middle");
  assert.equal(basic.length, 6);
  assert.equal(adv.length, 6);
  assert.notEqual(basic[0].correctWord, adv[0].correctWord);
  for (const w of adv) {
    assert.equal(w.options.length, 4);
    assert.ok(w.options.includes(w.correctWord));
  }
});

test("第一章主线阶段判定与任务目标随通关节点推进", () => {
  assert.equal(resolveStoryStage([]), "act1_intro");
  assert.equal(resolveStoryStage(["ft_bee_story"]), "act2_ambush");
  assert.equal(resolveStoryStage(["ft_bee_story", "cp_boss_teacher"]), "chapter1_done");

  assert.equal(getQuestObjective("act1_intro").target, "bee");
  assert.equal(getQuestObjective("act2_ambush").target, "nag");
  assert.equal(getQuestObjective("chapter1_done").target, null);
});

test("第一章 5 段剧情分镜对白合法且含宠物名与合法说话人", () => {
  const ids: CutsceneId[] = ["intro", "bee_pre", "nag_ambush", "nag_pre", "epilogue"];
  const validSpeakers = new Set(["fox", "bee", "nag", "narrator"]);
  for (const id of ids) {
    const lines = getChapter1Cutscene(id, "星尾", "campus");
    assert.ok(lines.length >= 2, `${id} 至少应有 2 句台词`);
    for (const line of lines) {
      assert.ok(validSpeakers.has(line.speaker));
      assert.ok(line.text.length > 0);
    }
  }
  const introFairytale = getChapter1Cutscene("intro", "星尾", "fairytale");
  assert.ok(introFairytale.some((l) => l.name === "星尾"));
});

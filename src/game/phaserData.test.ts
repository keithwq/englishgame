import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildNagWavesWithWeakWords,
  buildQuietMeaningChoices,
  getBeeStoryBeats,
  getChapter1Cutscene,
  getCourtyardShardWords,
  getNagWaves,
  getPetPassive,
  getQuestObjective,
  resolveStoryStage,
  type CutsceneId,
} from "./phaserData";

test("小蜜蜂 5 幕情景互动按不同教材等级产出对应词句、无剧透线索且含拼词阶段", () => {
  const levels = ["primary", "ket", "middle", "high"] as const;
  for (const lvl of levels) {
    const beats = getBeeStoryBeats(lvl, "阿狸");
    assert.equal(beats.length, 5);
    assert.ok(beats[0].en.includes("阿狸"));
    for (const b of beats) {
      assert.equal(b.orbs.length, 4);
      assert.ok(b.orbs.includes(b.targetWord));
      assert.ok(b.cue.length > 0);
      assert.notEqual(b.cue, b.zh);
      assert.ok(b.chargeMs > 0);
      if (b.beatIndex < 2) {
        assert.equal(b.mode, "cast");
      } else {
        assert.equal(b.mode, "spell");
        assert.ok(b.spellHoles.length >= 2);
        const tileChars = b.spellTiles.map((t) => t.ch);
        for (const holeIdx of b.spellHoles) {
          const ch = b.targetWord[holeIdx].toLowerCase();
          assert.ok(tileChars.includes(ch), `${b.targetWord} 缺少字母 ${ch}`);
        }
      }
    }
  }
  const primary = getBeeStoryBeats("primary", "阿狸");
  const high = getBeeStoryBeats("high", "阿狸");
  assert.notEqual(primary[0].targetWord, high[0].targetWord);
});

test("3 只初始语灵均返回差异化被动效果", () => {
  const fox = getPetPassive("fox");
  const dragon = getPetPassive("dragon");
  const cat = getPetPassive("cat");
  assert.equal(fox.extraHints, 1);
  assert.equal(dragon.startShield, 1);
  assert.ok(cat.chargeSpeedMult < 1);
  assert.notEqual(fox.label, dragon.label);
  const beeSpirit = getPetPassive("bee_spirit");
  const tribunalSpirit = getPetPassive("tribunal_spirit");
  assert.equal(beeSpirit.extraHints, 1);
  assert.ok(beeSpirit.chargeSpeedMult < 1);
  assert.equal(tribunalSpirit.startShield, 1);
  assert.ok(tribunalSpirit.chargeSpeedMult < 1);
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
  assert.equal(resolveStoryStage(["ch1_bee_meadow"]), "act2_ambush");
  assert.equal(resolveStoryStage(["ch1_bee_meadow", "ch1_nag_bridge"]), "chapter1_done");

  assert.equal(getQuestObjective("act1_intro").target, "bee");
  assert.equal(getQuestObjective("act2_ambush").target, "nag");
  assert.equal(getQuestObjective("chapter1_done").target, null);
});

test("4 档分龄过场剧情均合法且初中/高中/环球线绝不出现找书页低幼词", () => {
  const ids: CutsceneId[] = ["intro", "bee_pre", "nag_ambush", "nag_pre", "epilogue"];
  const validSpeakers = new Set(["fox", "bee", "nag", "narrator"]);
  for (const tier of ["fairytale", "campus", "youth", "global"] as const) {
    for (const id of ids) {
      const lines = getChapter1Cutscene(id, "星尾", tier);
      assert.ok(lines.length >= 2, `${tier}/${id} 至少应有 2 句台词`);
      for (const line of lines) {
        assert.ok(validSpeakers.has(line.speaker));
        assert.ok(line.text.length > 0);
        assert.ok(line.enText.length > 0);
        if (tier !== "fairytale") {
          assert.ok(!line.text.includes("书页"), `${tier}/${id} 不应提及书页`);
          assert.ok(!line.text.includes("护蜜小嗡"), `${tier}/${id} 不应提及护蜜小嗡`);
          assert.ok(!line.text.includes("絮叨怪"), `${tier}/${id} 不应提及絮叨怪`);
        }
      }
    }
  }
  const introFairytale = getChapter1Cutscene("intro", "星尾", "fairytale");
  assert.ok(introFairytale.some((l) => l.name === "星尾"));
});

test("4 档分龄阶段进度判定各走各的主线关卡", () => {
  assert.equal(resolveStoryStage([], "campus"), "act1_intro");
  assert.equal(resolveStoryStage(["ch1_cp_clocktower"], "campus"), "act2_ambush");
  assert.equal(resolveStoryStage(["ch2_cp_proctor"], "campus"), "chapter1_done");
  assert.equal(resolveStoryStage(["ch1_yt_crime_scene"], "youth"), "act2_ambush");
  assert.equal(resolveStoryStage(["ch2_yt_tribunal"], "youth"), "chapter1_done");
  assert.equal(resolveStoryStage(["ch1_gl_airport"], "global"), "act2_ambush");
  assert.equal(resolveStoryStage(["ch2_gl_summit"], "global"), "chapter1_done");
});

test("剧情对白按语灵物种动态匹配立绘且线索不直白复述中文释义", () => {
  const foxIntro = getChapter1Cutscene("intro", "阿狸", "fairytale", "fox");
  assert.equal(foxIntro[1].portrait, "/game-art/v9/pet-fox.png");

  const dragonBeePre = getChapter1Cutscene("bee_pre", "龙宝", "fairytale", "dragon");
  assert.equal(dragonBeePre.length, 4);
  assert.deepEqual(
    dragonBeePre.map((l) => l.speaker),
    ["bee", "fox", "bee", "fox"],
  );
  assert.equal(dragonBeePre[1].portrait, "/game-art/v9/pet-dragon.png");
  assert.ok(!dragonBeePre[0].text.includes("小狐狸"));

  const introLines = getChapter1Cutscene("intro", "小语", "fairytale");
  for (const l of introLines) {
    assert.ok(!l.text.includes("明天交差"));
  }

  const levels = ["primary", "ket", "middle", "high"] as const;
  for (const lvl of levels) {
    for (const beat of getBeeStoryBeats(lvl, "小语")) {
      assert.ok(!beat.cue.includes(`「${beat.meaning}」`));
      assert.ok(beat.cue.startsWith("失窃书页"));
    }
  }
});

test("庭院星屑词与小蜜蜂 5 幕目标词互不重叠", () => {
  const levels = ["primary", "ket", "middle", "high"] as const;
  for (const lvl of levels) {
    const shards = getCourtyardShardWords(lvl);
    const beats = getBeeStoryBeats(lvl, "小语");
    assert.equal(shards.length, 3);
    const targetSet = new Set(beats.map((b) => b.targetWord.toLowerCase()));
    for (const s of shards) {
      assert.ok(s.word.length > 0 && s.meaning.length > 0);
      assert.equal(
        targetSet.has(s.word.toLowerCase()),
        false,
        `${lvl} 庭院词 ${s.word} 不应与遭遇目标词重合`,
      );
    }
  }
});

test("薄弱词复仇波次优先插入错词并保持 6 波去重", () => {
  const waves = buildNagWavesWithWeakWords("ket", [
    { word: "forest", meaning: "森林", distractors: ["desert", "river", "mountain"] },
    { word: "homework", meaning: "作业", distractors: ["housework", "network", "firework"] },
  ]);
  assert.equal(waves.length, 6);
  assert.equal(waves[0].correctWord, "forest");
  assert.equal(waves[1].correctWord, "homework");
  const uniqueWords = new Set(waves.map((w) => w.correctWord.toLowerCase()));
  assert.equal(uniqueWords.size, 6);
  for (const w of waves) {
    assert.equal(w.options.length, 4);
    assert.ok(w.options.includes(w.correctWord));
  }
});

test("buildQuietMeaningChoices 生成 4 个不重复选项且含唯一正解与表情符号", () => {
  for (const [word, meaning] of [
    ["star", "星星"],
    ["lantern", "灯笼"],
    ["comet", "彗星"],
    ["aurora", "极光"],
  ]) {
    const choices = buildQuietMeaningChoices(word, meaning);
    assert.equal(choices.length, 4);
    const correctOnes = choices.filter((c) => c.isCorrect);
    assert.equal(correctOnes.length, 1);
    assert.equal(correctOnes[0].meaning, meaning);
    const meanings = new Set(choices.map((c) => c.meaning));
    assert.equal(meanings.size, 4);
    for (const c of choices) {
      assert.ok(c.id.length > 0);
      assert.ok(c.emoji.length > 0);
    }
  }
});

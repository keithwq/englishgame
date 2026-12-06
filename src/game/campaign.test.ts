import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildBossStageWaves,
  CAMPAIGN_BOSSES,
  CAMPAIGN_STAGES,
  computeCampaignProgress,
  getAgeDifficultyProfile,
  getCampaignStagesForTier,
  getStageBriefing,
  getStageStoryLines,
  getStoryStageBeats,
  resolveAgeTier,
} from "./campaign";

test("分龄自动映射与手动覆盖生效且难度参数梯度合理", () => {
  assert.equal(resolveAgeTier("primary", "auto"), "fairytale");
  assert.equal(resolveAgeTier("ket", "auto"), "campus");
  assert.equal(resolveAgeTier("middle", "auto"), "campus");
  assert.equal(resolveAgeTier("high", "auto"), "youth");
  assert.equal(resolveAgeTier("ket", "fairytale"), "fairytale");
  assert.equal(resolveAgeTier("ket", "youth"), "youth");

  const ft = getAgeDifficultyProfile("fairytale");
  const cp = getAgeDifficultyProfile("campus");
  const yt = getAgeDifficultyProfile("youth");
  assert.ok(ft.chargeSpeedMult < cp.chargeSpeedMult);
  assert.ok(cp.chargeSpeedMult < yt.chargeSpeedMult);
  assert.ok(ft.castBeatCount > cp.castBeatCount);
  assert.ok(cp.castBeatCount > yt.castBeatCount);
  assert.ok(ft.nagSpeedMult < cp.nagSpeedMult);
  assert.ok(cp.nagSpeedMult < yt.nagSpeedMult);
});

test("不同分龄既有共同主线也有各自专属关卡", () => {
  const ftKeys = getCampaignStagesForTier("fairytale").map((s) => s.key);
  const cpKeys = getCampaignStagesForTier("campus").map((s) => s.key);
  const ytKeys = getCampaignStagesForTier("youth").map((s) => s.key);

  assert.deepEqual(ftKeys, ["ch1_bee_meadow", "ch1_ft_firefly", "ch1_nag_bridge"]);
  assert.deepEqual(cpKeys, ["ch1_bee_meadow", "ch1_cp_clocktower", "ch1_nag_bridge", "ch2_cp_riddle"]);
  assert.deepEqual(ytKeys, ["ch1_bee_meadow", "ch1_yt_cipher", "ch1_nag_bridge", "ch2_yt_tribunal"]);

  assert.ok(!cpKeys.includes("ch1_ft_firefly"));
  assert.ok(!ftKeys.includes("ch2_yt_tribunal"));
});

test("单一主线顺序解锁且进度严格一致", () => {
  const s0 = computeCampaignProgress("campus", {});
  assert.equal(s0.clearedCount, 0);
  assert.equal(s0.totalCount, 4);
  assert.equal(s0.currentStage?.key, "ch1_bee_meadow");
  assert.equal(s0.stages[0].unlocked, true);
  assert.equal(s0.stages[1].unlocked, false);
  assert.equal(s0.stages[2].unlocked, false);

  const s1 = computeCampaignProgress("campus", { ch1_bee_meadow: 3 });
  assert.equal(s1.clearedCount, 1);
  assert.equal(s1.currentStage?.key, "ch1_cp_clocktower");
  assert.equal(s1.stages[1].unlocked, true);
  assert.equal(s1.stages[2].unlocked, false);

  const sAll = computeCampaignProgress("fairytale", {
    ch1_bee_meadow: 3,
    ch1_ft_firefly: 2,
    ch1_nag_bridge: 3,
  });
  assert.equal(sAll.allCleared, true);
  assert.equal(sAll.currentStage, null);
});

test("同一剧情关按年龄档调整识词/拼词比例并按教材注入词句", () => {
  const ftBeats = getStoryStageBeats("ch1_bee_meadow", "ket", "fairytale", "团团");
  const ytBeats = getStoryStageBeats("ch1_bee_meadow", "high", "youth", "团团");

  assert.equal(ftBeats.filter((b) => b.mode === "cast").length, 3);
  assert.equal(ftBeats.filter((b) => b.mode === "spell").length, 2);

  assert.equal(ytBeats.filter((b) => b.mode === "cast").length, 1);
  assert.equal(ytBeats.filter((b) => b.mode === "spell").length, 4);
  assert.notEqual(ftBeats[0].targetWord, ytBeats[0].targetWord);
  assert.ok(ytBeats[0].en.includes("团团"));

  for (const st of CAMPAIGN_STAGES.filter((x) => x.kind === "story")) {
    const lines = getStageStoryLines(st.key, "ket", "阿狸");
    assert.equal(lines.length, 5, `${st.key} 应有 5 句`);
  }
});

test("BOSS 战波次支持 FSRS 薄弱词优先注入、分龄变速与 BOSS 图鉴对应", () => {
  const waves = buildBossStageWaves("ch1_nag_bridge", "ket", "youth", [
    { word: "forest", meaning: "森林", distractors: ["desert", "river", "mountain"] },
  ]);
  assert.equal(waves.length, 6);
  assert.equal(waves[0].correctWord, "forest");
  const baseCampus = buildBossStageWaves("ch1_nag_bridge", "ket", "campus");
  assert.ok(waves[1].speed > baseCampus[0].speed);

  const tribunal = buildBossStageWaves("ch2_yt_tribunal", "high", "youth");
  assert.equal(tribunal.length, 6);
  assert.ok(CAMPAIGN_BOSSES.boss_nag);
  assert.ok(CAMPAIGN_BOSSES.boss_tribunal);
});

test("所有 7 个战役关卡均有完备的大地图情报（学习目标、难点、单词与语法数量）", () => {
  assert.equal(CAMPAIGN_STAGES.length, 7);
  for (const st of CAMPAIGN_STAGES) {
    const tier = st.ageTiers[0];
    const brief = getStageBriefing(st.key, "ket", tier);
    assert.ok(brief.wordCount >= 5, `${st.key} 单词数量应>=5`);
    assert.ok(brief.grammarCount >= 2, `${st.key} 语法数量应>=2`);
    assert.ok(brief.learningGoal.length > 0);
    assert.ok(brief.challengePoint.length > 0);
    assert.ok(brief.grammarFocus.length > 0);
    assert.ok(brief.modeSummary.length > 0);
    assert.ok(brief.difficultyLabel.length > 0);
  }
});

test("所有剧情关题干与 BOSS 波次均包含中英双语对白及无剧透英文旁白", () => {
  const levels = ["primary", "ket", "middle", "high"] as const;
  for (const st of CAMPAIGN_STAGES) {
    assert.ok(st.enemySpeaker === "bee" || st.enemySpeaker === "nag");
    assert.ok(st.enemyHitLines.length >= 2);
    assert.ok(st.enemyMissLine.zh.length > 0 && st.enemyMissLine.en.length > 0);
    assert.ok(st.enemyVictoryLine.zh.length > 0 && st.enemyVictoryLine.en.length > 0);

    if (st.enemySpeaker === "nag") {
      for (const h of st.enemyHitLines) {
        assert.ok(!h.zh.includes("嗡"), `${st.key} 非蜜蜂敌人不应嗡嗡叫`);
      }
      assert.ok(!st.enemyMissLine.zh.includes("蛰"), `${st.key} 非蜜蜂敌人不应说吃我一蛰`);
    }

    if (st.kind === "story") {
      for (const lvl of levels) {
        const beats = getStoryStageBeats(st.key, lvl, "campus", "小语");
        for (const b of beats) {
          assert.ok(b.beeBubble.length > 0);
          assert.ok(b.beeBubbleEn.length > 0);
          assert.ok(b.cue.length > 0);
          assert.ok(b.cueEn.length > 0);
          assert.ok(!b.beeBubble.includes("用哪个词"), `${st.key} 敌人对白不应出戏问用哪个词`);
          if (st.enemySpeaker === "nag") {
            assert.ok(!b.beeBubble.includes("嗡"), `${st.key} 非蜜蜂敌人对话不应嗡嗡叫`);
          }
          const escaped = b.targetWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          assert.equal(
            new RegExp(`\\b${escaped}\\b`, "i").test(b.cueEn),
            false,
            `${st.key} (${lvl}) 英文旁白不应剧透目标词 ${b.targetWord}`,
          );
        }
      }
    } else {
      for (const lvl of levels) {
        const waves = buildBossStageWaves(st.key, lvl, "campus");
        for (const w of waves) {
          assert.ok(w.nagBubble.length > 0);
          assert.ok(w.nagBubbleEn.length > 0);
          const escaped = w.correctWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          assert.equal(
            new RegExp(`\\b${escaped}\\b`, "i").test(w.nagBubbleEn),
            false,
            `${st.key} (${lvl}) BOSS 英文台词不应剧透 ${w.correctWord}`,
          );
        }
      }
    }
  }
});

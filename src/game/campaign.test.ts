import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildBossStageWaves,
  CAMPAIGN_BOSSES,
  CAMPAIGN_STAGES,
  computeAuthoritativeBattleSettlement,
  computeCampaignProgress,
  countOtherCourseClears,
  findCampaignStage,
  getAgeDifficultyProfile,
  getCampaignStagesForTier,
  getClearedStarsForCourse,
  getRebuttalStageRounds,
  getStageBriefing,
  getStageStoryLines,
  getStoryStageBeats,
  getVictoryHeadline,
  groupClearedStarsByCourse,
  isNoPressureCourse,
  resolveAgeTier,
  toBossWaveBand,
  toLevelCode,
} from "./campaign";
import { ALL_COURSE_CODES } from "./placement";

test("分龄自动映射与手动覆盖生效且难度参数梯度合理", () => {
  assert.equal(resolveAgeTier("primary", "auto"), "fairytale");
  assert.equal(resolveAgeTier("ket", "auto"), "campus");
  assert.equal(resolveAgeTier("middle", "auto"), "campus");
  assert.equal(resolveAgeTier("high", "auto"), "youth");
  assert.equal(resolveAgeTier("ielts", "auto"), "global");
  assert.equal(resolveAgeTier("ket", "fairytale"), "fairytale");
  assert.equal(resolveAgeTier("ket", "youth"), "youth");
  assert.equal(resolveAgeTier("ket", "global"), "global");

  const ft = getAgeDifficultyProfile("fairytale");
  const cp = getAgeDifficultyProfile("campus");
  const yt = getAgeDifficultyProfile("youth");
  const gl = getAgeDifficultyProfile("global");
  assert.ok(ft.chargeSpeedMult < cp.chargeSpeedMult);
  assert.ok(cp.chargeSpeedMult < yt.chargeSpeedMult);
  assert.ok(yt.chargeSpeedMult < gl.chargeSpeedMult);
  assert.ok(ft.castBeatCount > cp.castBeatCount);
  assert.ok(cp.castBeatCount > yt.castBeatCount);
  assert.ok(ft.nagSpeedMult < cp.nagSpeedMult);
  assert.ok(cp.nagSpeedMult < yt.nagSpeedMult);
  assert.ok(yt.nagSpeedMult < gl.nagSpeedMult);
});

test("4 档分龄各自拥有完全独立的主线关卡，初高中及成人绝不混入找书页关卡", () => {
  const ftKeys = getCampaignStagesForTier("fairytale").map((s) => s.key);
  const cpKeys = getCampaignStagesForTier("campus").map((s) => s.key);
  const ytKeys = getCampaignStagesForTier("youth").map((s) => s.key);
  const glKeys = getCampaignStagesForTier("global").map((s) => s.key);

  assert.deepEqual(ftKeys, ["ch1_bee_meadow", "ch1_ft_firefly", "ch1_nag_bridge"]);
  assert.deepEqual(cpKeys, ["ch1_cp_clocktower", "ch1_cp_hallway", "ch2_cp_riddle", "ch2_cp_proctor"]);
  assert.deepEqual(ytKeys, ["ch1_yt_crime_scene", "ch1_yt_cipher", "ch2_yt_rebuttal", "ch2_yt_tribunal"]);
  assert.deepEqual(glKeys, ["ch1_gl_airport", "ch1_gl_seminar", "ch2_gl_negotiation", "ch2_gl_summit"]);

  const allSets = [ftKeys, cpKeys, ytKeys, glKeys];
  const combined = allSets.flat();
  assert.equal(new Set(combined).size, combined.length, "4 条主线关卡应完全互不重叠");

  for (const tier of ["campus", "youth", "global"] as const) {
    for (const st of getCampaignStagesForTier(tier)) {
      const joined = `${st.title} ${st.subtitle} ${st.enemyName} ${st.learningGoal}`;
      assert.ok(!joined.includes("书页"), `${tier}/${st.key} 不应出现书页设定`);
      assert.ok(!joined.includes("护蜜小嗡"), `${tier}/${st.key} 不应出现护蜜小嗡`);
      assert.ok(!joined.includes("絮叨怪"), `${tier}/${st.key} 不应出现絮叨怪`);
    }
  }
});

test("单一主线顺序解锁且进度严格一致", () => {
  const s0 = computeCampaignProgress("campus", {});
  assert.equal(s0.clearedCount, 0);
  assert.equal(s0.totalCount, 4);
  assert.equal(s0.currentStage?.key, "ch1_cp_clocktower");
  assert.equal(s0.stages[0].unlocked, true);
  assert.equal(s0.stages[1].unlocked, false);
  assert.equal(s0.stages[2].unlocked, false);

  const s1 = computeCampaignProgress("campus", { ch1_cp_clocktower: 3 });
  assert.equal(s1.clearedCount, 1);
  assert.equal(s1.currentStage?.key, "ch1_cp_hallway");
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
  assert.ok(CAMPAIGN_BOSSES.boss_proctor);
  assert.ok(CAMPAIGN_BOSSES.boss_tribunal);
  assert.ok(CAMPAIGN_BOSSES.boss_summit);
});

test("所有 15 个战役关卡均有完备的大地图情报（学习目标、难点、单词与语法数量）", () => {
  assert.equal(CAMPAIGN_STAGES.length, 15);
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

test("所有剧情关、反驳战与 BOSS 波次均包含双语对白且无剧透", () => {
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
    } else if (st.kind === "rebuttal") {
      const rounds = getRebuttalStageRounds(st.key, "high", st.ageTiers[0], "小语");
      assert.equal(rounds.length, 5, `${st.key} 应有 5 轮逻辑反驳`);
      for (const r of rounds) {
        assert.equal(r.options.length, 4);
        assert.equal(new Set(r.options).size, 4);
        assert.ok(r.options.includes(r.targetWord));
        assert.ok(r.claimEn.length > 0 && r.claimZh.length > 0);
        assert.ok(r.counterEn.toLowerCase().includes(r.targetWord.toLowerCase()));
        assert.ok(r.verdictZh.length > 0 && r.flawHint.length > 0);
        const escaped = r.targetWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const re = new RegExp(`\\b${escaped}\\b`, "i");
        assert.equal(re.test(r.claimEn), false, `${st.key}/${r.id} claimEn 不应剧透 ${r.targetWord}`);
        assert.equal(re.test(r.opponentBubbleEn), false, `${st.key}/${r.id} opponentBubbleEn 不应剧透 ${r.targetWord}`);
        assert.equal(re.test(r.flawHint), false, `${st.key}/${r.id} flawHint 不应剧透 ${r.targetWord}`);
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

test("全部 11 门课程均正确映射词阶、分龄档位与 BOSS 波次难度", () => {
  const expected: Record<
    string,
    { level: "primary" | "ket" | "middle" | "high"; ageTier: "fairytale" | "campus" | "youth" | "global"; bossBand: "basic" | "advanced" }
  > = {
    toddler: { level: "primary", ageTier: "fairytale", bossBand: "basic" },
    primary: { level: "primary", ageTier: "fairytale", bossBand: "basic" },
    oxford: { level: "primary", ageTier: "fairytale", bossBand: "basic" },
    transition: { level: "ket", ageTier: "campus", bossBand: "basic" },
    ket: { level: "ket", ageTier: "campus", bossBand: "basic" },
    nce: { level: "ket", ageTier: "campus", bossBand: "basic" },
    middle: { level: "middle", ageTier: "campus", bossBand: "advanced" },
    pet: { level: "middle", ageTier: "campus", bossBand: "advanced" },
    high: { level: "high", ageTier: "youth", bossBand: "advanced" },
    fce: { level: "high", ageTier: "youth", bossBand: "advanced" },
    ielts: { level: "high", ageTier: "global", bossBand: "advanced" },
  };

  for (const code of ALL_COURSE_CODES) {
    const exp = expected[code];
    assert.equal(toLevelCode(code), exp.level, `${code} level`);
    assert.equal(resolveAgeTier(code, "auto"), exp.ageTier, `${code} ageTier`);
    assert.equal(toBossWaveBand(code), exp.bossBand, `${code} bossBand`);

    const beats = getStoryStageBeats("ch1_bee_meadow", code, exp.ageTier, "阿狸");
    assert.equal(beats.length, 5, `${code} story beats`);
    const waves = buildBossStageWaves("ch1_nag_bridge", code, exp.ageTier);
    assert.equal(waves.length, 6, `${code} boss waves`);
    const brief = getStageBriefing("ch1_nag_bridge", code, exp.ageTier);
    assert.equal(brief.wordCount, 6);
  }

  const middleWords = buildBossStageWaves("ch1_nag_bridge", "middle", "campus").map((w) => w.correctWord);
  const petWords = buildBossStageWaves("ch1_nag_bridge", "pet", "campus").map((w) => w.correctWord);
  assert.deepEqual(petWords, middleWords);

  const highWords = buildBossStageWaves("ch1_nag_bridge", "high", "youth").map((w) => w.correctWord);
  const fceWords = buildBossStageWaves("ch1_nag_bridge", "fce", "youth").map((w) => w.correctWord);
  const ieltsWords = buildBossStageWaves("ch1_nag_bridge", "ielts", "youth").map((w) => w.correctWord);
  assert.deepEqual(fceWords, highWords);
  assert.deepEqual(ieltsWords, highWords);
});

test("胜利标题随星级区分，1星/2星不显示满分且服务端权威结算防虚报", () => {
  for (const tier of ["fairytale", "campus", "youth", "global"] as const) {
    for (const kind of ["bee", "nag", "rebuttal"] as const) {
      const s1 = getVictoryHeadline(tier, 1, kind);
      const s2 = getVictoryHeadline(tier, 2, kind);
      const s3 = getVictoryHeadline(tier, 3, kind);
      assert.ok(!s1.includes("满分"), `${tier}/${kind} 1星不应出现满分: ${s1}`);
      assert.ok(!s2.includes("满分"), `${tier}/${kind} 2星不应出现满分: ${s2}`);
      assert.ok(s3.length > 0);
    }
  }
  assert.equal(getVictoryHeadline("campus", 3, "bee"), "循环打破，满分通关！");
  assert.equal(getVictoryHeadline("campus", 1, "bee"), "踩点冲线，险胜过关！");

  const stage = findCampaignStage("ch1_cp_clocktower")!;
  const forged = computeAuthoritativeBattleSettlement({
    stage,
    cleared: true,
    clientStars: 3,
    clientScore: 100,
    hearts: 1,
    maxHearts: 3,
    mistakes: 2,
    wordResults: [
      { word: "alarm", correct: true },
      { word: "homework", correct: true },
      { word: "backpack", correct: true },
      { word: "speed", correct: true },
      { word: "seat", correct: true },
    ],
  });
  assert.equal(forged.stars, 1);
  assert.equal(forged.score, 84);

  const partial = computeAuthoritativeBattleSettlement({
    stage,
    cleared: true,
    clientStars: 3,
    clientScore: 100,
    wordResults: [
      { word: "alarm", correct: true },
      { word: "homework", correct: false },
    ],
  });
  assert.equal(partial.stars, 1);
});

test("ch1_cp_clocktower KET 档语法目标与干扰项贴合实际题面", () => {
  const ketBrief = getStageBriefing("ch1_cp_clocktower", "ket", "campus");
  assert.ok(!ketBrief.grammarFocus.includes("notwithstanding"));
  assert.ok(ketBrief.grammarFocus.includes("yet"));

  const middleBrief = getStageBriefing("ch1_cp_clocktower", "middle", "campus");
  assert.ok(middleBrief.grammarFocus.includes("despite"));

  const ketBeats = getStoryStageBeats("ch1_cp_clocktower", "ket", "campus", "Lumi");
  const allOrbs = ketBeats.flatMap((b) => b.orbs);
  for (const banned of ["sugar", "scarf", "stamp", "sandwich", "spoon", "sheep"]) {
    assert.equal(allOrbs.includes(banned), false, `KET 档不应出现不搭边干扰项 ${banned}`);
  }
});

test("toddler 无压启蒙模式全程走听音选词、不切拼写且低龄线索口语化", () => {
  assert.equal(isNoPressureCourse("toddler"), true);
  assert.equal(isNoPressureCourse("primary"), false);
  assert.equal(isNoPressureCourse("ket"), false);

  for (const stageKey of ["ch1_bee_meadow", "ch1_ft_firefly"]) {
    const beats = getStoryStageBeats(stageKey, "toddler", "fairytale", "Lumi");
    assert.equal(beats.length, 5);
    assert.ok(
      beats.every((b) => b.mode === "cast" && b.spellHoles.length === 0 && b.spellTiles.length === 0),
      `${stageKey} toddler 全程应为无压 cast 模式`,
    );
  }

  const primaryMeadow = getStoryStageBeats("ch1_bee_meadow", "primary", "fairytale", "Lumi");
  assert.equal(primaryMeadow.some((b) => b.mode === "spell"), true);
  for (const beat of primaryMeadow) {
    assert.equal(beat.cue.includes("高木蔽日"), false);
    assert.equal(beat.cue.includes("并肩同行"), false);
    assert.equal(beat.cue.includes("珍藏"), false);
  }
});

test("多课程切换下的主线通关记录按 courseCode 严格隔离且统计跨课通关数", () => {
  const rows = [
    { nodeKey: "ch1_yt_crime_scene", courseCode: "high", stars: 2 },
    { nodeKey: "ch1_yt_crime_scene", courseCode: "high", stars: 3 },
    { nodeKey: "ch2_yt_rebuttal", courseCode: "high", stars: 2 },
    { nodeKey: "ch1_cp_clocktower", courseCode: "ket", stars: 1 },
  ];

  const grouped = groupClearedStarsByCourse(rows);
  assert.deepEqual(grouped.high, { ch1_yt_crime_scene: 3, ch2_yt_rebuttal: 2 });
  assert.deepEqual(grouped.ket, { ch1_cp_clocktower: 1 });
  assert.equal(grouped.middle, undefined);

  assert.deepEqual(getClearedStarsForCourse(rows, "high"), {
    ch1_yt_crime_scene: 3,
    ch2_yt_rebuttal: 2,
  });
  assert.deepEqual(getClearedStarsForCourse(rows, "middle"), {});

  assert.equal(countOtherCourseClears(rows, "high"), 1);
  assert.equal(countOtherCourseClears(rows, "ket"), 2);
  assert.equal(countOtherCourseClears(rows, "middle"), 3);
});

test("buildBossStageWaves 支持特训模式下注入最多 6 个薄弱词波次并保持去重", () => {
  const weakSeeds = [
    { word: "alpha", meaning: "阿尔法", distractors: ["beta", "gamma", "delta"] },
    { word: "bravo", meaning: "喝彩", distractors: ["charlie", "echo", "foxtrot"] },
    { word: "cipher", meaning: "密码", distractors: ["clue", "lock", "key"] },
    { word: "diligent", meaning: "勤奋的", distractors: ["lazy", "calm", "bold"] },
    { word: "epilogue", meaning: "尾声", distractors: ["prologue", "index", "draft"] },
    { word: "Alpha", meaning: "重复忽略", distractors: ["x", "y", "z"] },
  ];

  const defaultWaves = buildBossStageWaves("ch1_nag_bridge", "high", "youth", weakSeeds);
  assert.equal(defaultWaves.filter((w) => w.id.startsWith("weak_")).length, 3);

  const revengeWaves = buildBossStageWaves("ch1_nag_bridge", "high", "youth", weakSeeds, {
    maxWeakWaves: 6,
  });
  assert.equal(revengeWaves.length, 6);
  assert.equal(revengeWaves.filter((w) => w.id.startsWith("weak_")).length, 5);
  assert.deepEqual(
    revengeWaves.slice(0, 5).map((w) => w.correctWord),
    ["alpha", "bravo", "cipher", "diligent", "epilogue"],
  );
});

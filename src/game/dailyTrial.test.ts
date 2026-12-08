import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildDailyTrialBeats,
  computeTrialSettlement,
  DAILY_TRIAL_NODE_KEY,
  isHighExamTier,
  selectTrialWordSeeds,
  type TrialWordCandidate,
} from "./dailyTrial";
import { buildSubmittedSpellWord, reconcileSpellSelection } from "./spellHint";

test("selectTrialWordSeeds 从全量词库优先抽取到期/错词并按 seed 轮换去重（无 250-300 上限）", () => {
  const now = new Date("2026-12-07T12:00:00Z");
  const words: TrialWordCandidate[] = Array.from({ length: 1500 }, (_, i) => ({
    id: `w_${i}`,
    text: `word${i}`,
    meaning: `释义${i}`,
    phonetic: `/w${i}/`,
    frequency: i + 1,
  }));
  // 插入不同大小写的重复词确认去重
  words.push({
    id: "w_dup",
    text: "Word1400",
    meaning: "重复释义",
    phonetic: null,
    frequency: 1,
  });

  const progress = [
    {
      wordId: "w_1400",
      due: new Date("2026-12-06T12:00:00Z"),
      reps: 3,
      wrongCount: 2,
      everWrong: true,
    },
    {
      wordId: "w_1450",
      due: new Date("2026-12-08T12:00:00Z"),
      reps: 1,
      wrongCount: 1,
      everWrong: true,
    },
  ];

  const pickedA = selectTrialWordSeeds(words, progress, { now, limit: 6, seed: 101 });
  const pickedB = selectTrialWordSeeds(words, progress, { now, limit: 6, seed: 202 });

  assert.equal(pickedA.length, 6);
  assert.equal(pickedB.length, 6);
  assert.ok(
    pickedA.some((s) => s.word.toLowerCase() === "word1400"),
    "FSRS 到期错词应被优先选入",
  );
  assert.ok(
    pickedA.some((s) => s.word.toLowerCase() === "word1450"),
    "everWrong 薄弱词应优先于普通未学词",
  );
  assert.equal(
    new Set(pickedA.map((s) => s.word.toLowerCase())).size,
    6,
    "选词结果应按小写去重",
  );

  // 未学词部分应随 seed 跨越 300 以后范围轮换
  const unseenA = pickedA.slice(2).map((s) => s.word);
  const unseenB = pickedB.slice(2).map((s) => s.word);
  assert.notDeepEqual(unseenA, unseenB, "不同 seed 应在全词库中采样不同词组");
});

test("buildDailyTrialBeats 生成混合识词/拼词题面，非纯字母短语自动降级为 cast", () => {
  const seeds = [
    { word: "discrepancy", meaning: "差异；矛盾", phonetic: "/dɪˈskrepənsi/", isReview: true },
    { word: "in spite of", meaning: "尽管", phonetic: undefined, isReview: false },
    { word: "go", meaning: "去", phonetic: "/ɡəʊ/", isReview: false },
    { word: "evidence", meaning: "证据", phonetic: "/ˈevɪdəns/", isReview: false },
    { word: "cooperate", meaning: "合作", phonetic: "/kəʊˈɒpəreɪt/", isReview: false },
    { word: "resilient", meaning: "有韧性的", phonetic: "/rɪˈzɪliənt/", isReview: false },
  ];
  const pool = ["alpha", "bravo", "cargo", "delta", "epoch", "flora", "glide", "haven"];

  for (const ageTier of ["fairytale", "campus", "youth", "global"] as const) {
    const beats = buildDailyTrialBeats({
      courseCode: "high",
      ageTier,
      petName: "Lumi",
      seeds,
      distractorPool: pool,
      seed: 19,
    });
    assert.equal(beats.length, 6);

    const phraseBeat = beats.find((b) => b.targetWord === "in spite of");
    const shortBeat = beats.find((b) => b.targetWord === "go");
    assert.equal(phraseBeat?.mode, "cast");
    assert.equal(shortBeat?.mode, "cast");

    const spellBeats = beats.filter((b) => b.mode === "spell");
    assert.ok(spellBeats.length >= 2, `${ageTier} 应至少包含 2 道拼写题`);

    for (const b of beats) {
      assert.equal(b.orbs.length, 4);
      assert.equal(new Set(b.orbs.map((o) => o.toLowerCase())).size, 4);
      assert.ok(b.orbs.includes(b.targetWord));
      assert.ok(b.beeBubble.length > 0 && b.beeBubbleEn.length > 0);
      assert.ok(b.cue.length > 0 && b.cueEn.length > 0);

      if (b.mode === "spell") {
        assert.ok(b.spellHoles.length >= 2);
        const rec = reconcileSpellSelection({
          targetWord: b.targetWord,
          spellHoles: b.spellHoles,
          spellTiles: b.spellTiles,
          autoFilledIndices: [],
          pickedTileIds: [],
        });
        const picked: number[] = [];
        const used = new Set<number>();
        for (const h of rec.remainingHoles) {
          const ch = b.targetWord[h]!.toLowerCase();
          const tile = b.spellTiles.find((t) => !used.has(t.id) && t.ch.toLowerCase() === ch);
          assert.ok(tile, `Missing tile '${ch}' for ${b.targetWord}`);
          used.add(tile.id);
          picked.push(tile.id);
        }
        const built = buildSubmittedSpellWord(
          b.targetWord,
          rec.remainingHoles,
          b.spellTiles,
          picked,
        );
        assert.equal(built.toLowerCase(), b.targetWord.toLowerCase());
      }
    }
  }
});

test("computeTrialSettlement 权威校验星级并安全返回试炼结算数值", () => {
  assert.equal(DAILY_TRIAL_NODE_KEY, "daily_trial");

  const perfect = computeTrialSettlement({
    cleared: true,
    clientStars: 3,
    clientScore: 100,
    hearts: 3,
    maxHearts: 3,
    mistakes: 0,
    totalBeats: 6,
    wordResults: Array.from({ length: 6 }, (_, i) => ({ word: `w${i}`, correct: true })),
  });
  assert.equal(perfect.cleared, true);
  assert.equal(perfect.stars, 3);
  assert.ok(perfect.coinsEarned >= 30);
  assert.ok(perfect.xpEarned >= 30);

  const forged = computeTrialSettlement({
    cleared: true,
    clientStars: 3,
    clientScore: 100,
    hearts: 1,
    maxHearts: 3,
    mistakes: 2,
    totalBeats: 6,
    wordResults: Array.from({ length: 6 }, (_, i) => ({ word: `w${i}`, correct: i > 1 })),
  });
  assert.equal(forged.stars, 1);

  const failed = computeTrialSettlement({
    cleared: false,
    clientStars: 3,
    clientScore: 40,
    hearts: 0,
    maxHearts: 3,
    mistakes: 3,
    totalBeats: 6,
    wordResults: [],
  });
  assert.equal(failed.cleared, false);
  assert.equal(failed.stars, 0);
  assert.equal(failed.coinsEarned, 0);
  assert.equal(failed.xpEarned, 8);
});

test("M3-1: youth/global 试炼自动注入同义替换（paraphrase）与听音直拼（dictation），低龄保持 standard", () => {
  assert.equal(isHighExamTier("youth"), true);
  assert.equal(isHighExamTier("global"), true);
  assert.equal(isHighExamTier("campus"), false);
  assert.equal(isHighExamTier("fairytale"), false);

  const seeds = [
    {
      word: "mitigate",
      meaning: "v. 减轻；缓和",
      phonetic: "/ˈmɪtɪɡeɪt/",
      example: "New policies aim to mitigate the impact of climate change.",
      isReview: false,
    },
    {
      word: "discrepancy",
      meaning: "n. 差异；矛盾",
      phonetic: "/dɪˈskrepənsi/",
      example: "Auditors found a sharp discrepancy between the two reports.",
      isReview: true,
    },
    {
      word: "substantial",
      meaning: "adj. 大量的；实质性的",
      phonetic: "/səbˈstænʃl/",
      example: "There is substantial evidence supporting the hypothesis.",
      isReview: false,
    },
    {
      word: "evidence",
      meaning: "n. 证据；证明",
      phonetic: "/ˈevɪdəns/",
      example: "The witness presented clear evidence in court.",
      isReview: false,
    },
    {
      word: "consensus",
      meaning: "n. 共识；一致意见",
      phonetic: "/kənˈsensəs/",
      example: "Researchers reached a broad consensus after the seminar.",
      isReview: false,
    },
    {
      word: "resilient",
      meaning: "adj. 有韧性的；能迅速恢复的",
      phonetic: "/rɪˈzɪliənt/",
      example: "Local ecosystems proved remarkably resilient after the storm.",
      isReview: false,
    },
  ];
  const pool = ["alleviate", "fragment", "nominal", "plausible", "volatile", "coherent", "scrutiny"];

  for (const ageTier of ["youth", "global"] as const) {
    const beats = buildDailyTrialBeats({
      courseCode: ageTier === "global" ? "ielts" : "high",
      ageTier,
      petName: "Lumi",
      seeds,
      distractorPool: pool,
      seed: 42,
    });
    const paraphraseBeats = beats.filter((b) => b.challengeType === "paraphrase");
    const dictationBeats = beats.filter((b) => b.challengeType === "dictation");

    assert.ok(paraphraseBeats.length >= 2, `${ageTier} 应包含至少 2 道同义替换/搭配题`);
    assert.ok(dictationBeats.length >= 2, `${ageTier} 应包含至少 2 道听音直拼题`);

    for (const pb of paraphraseBeats) {
      assert.equal(pb.mode, "cast");
      assert.ok(pb.paraphrasePrompt && pb.paraphrasePrompt.length >= 8, "paraphrasePrompt 不能为空");
      assert.ok(pb.collocationTag && pb.collocationTag.length > 0, "collocationTag 不能为空");
      assert.equal(
        pb.paraphrasePrompt.toLowerCase().includes(pb.targetWord.toLowerCase()),
        false,
        "paraphrasePrompt 不应直接泄露目标词",
      );
    }

    for (const db of dictationBeats) {
      assert.equal(db.mode, "spell");
      assert.ok(db.spellHoles.length >= 2);
      assert.ok(db.spellTiles.length >= db.spellHoles.length);
    }
  }

  // campus / fairytale 保持 standard，toddler 保持全程 cast 无压
  const campusBeats = buildDailyTrialBeats({
    courseCode: "ket",
    ageTier: "campus",
    petName: "Lumi",
    seeds,
    distractorPool: pool,
    seed: 42,
  });
  assert.ok(campusBeats.every((b) => (b.challengeType ?? "standard") === "standard"));

  const toddlerBeats = buildDailyTrialBeats({
    courseCode: "toddler",
    ageTier: "fairytale",
    petName: "Lumi",
    seeds,
    distractorPool: pool,
    seed: 42,
  });
  assert.ok(toddlerBeats.every((b) => b.mode === "cast" && (b.challengeType ?? "standard") === "standard"));
});

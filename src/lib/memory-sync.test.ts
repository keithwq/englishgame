import { test } from "node:test";
import assert from "node:assert/strict";
import { aggregateWordAttempts } from "./memory-sync";

test("aggregateWordAttempts 折叠同一单词的多次作答，任意一次失误即判错", () => {
  const res = aggregateWordAttempts([
    { word: "Forest", meaning: "森林", phonetic: "/ˈfɒrɪst/", correct: true, elapsedMs: 2400 },
    { word: "forest", meaning: "森林", correct: false, elapsedMs: 4100 },
    { word: "golden", meaning: "金色的", correct: true, elapsedMs: 3200 },
    { word: "golden", meaning: "金色的", correct: true, elapsedMs: 1800 },
    { word: "   ", meaning: "空白", correct: false },
  ]);

  assert.equal(res.length, 2);
  assert.equal(res[0].word, "Forest");
  assert.equal(res[0].correct, false);
  assert.equal(res[0].phonetic, "/ˈfɒrɪst/");

  assert.equal(res[1].word, "golden");
  assert.equal(res[1].correct, true);
  assert.equal(res[1].elapsedMs, 1800);
});

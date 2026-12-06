import { test } from "node:test";
import assert from "node:assert/strict";
import { matchSpokenWord } from "./speechMatch";

test("matchSpokenWord 精确匹配、句子包含与复合词空格拆分", () => {
  const exact = matchSpokenWord("lantern", ["Lantern."]);
  assert.equal(exact.matched, true);
  assert.equal(exact.score, 100);

  const inSentence = matchSpokenWord("breeze", ["the cool breeze"]);
  assert.equal(inSentence.matched, true);

  const splitCompound = matchSpokenWord("starlight", ["star light"]);
  assert.equal(splitCompound.matched, true);
});

test("matchSpokenWord 容忍轻微语音识别拼写偏差与单复数", () => {
  const plural = matchSpokenWord("comet", ["comets"]);
  assert.equal(plural.matched, true);

  const nearLong = matchSpokenWord("serenity", ["sereniti"]);
  assert.equal(nearLong.matched, true);

  const nearShort = matchSpokenWord("star", ["starr"]);
  assert.equal(nearShort.matched, true);
});

test("matchSpokenWord 拒绝完全不相干的发音或空白输入", () => {
  const mismatch = matchSpokenWord("meadow", ["banana", "elephant"]);
  assert.equal(mismatch.matched, false);

  const shortMismatch = matchSpokenWord("moon", ["sun", "desk"]);
  assert.equal(shortMismatch.matched, false);

  const empty = matchSpokenWord("willow", ["", "   "]);
  assert.equal(empty.matched, false);
  assert.equal(empty.score, 0);
});

test("matchSpokenWord 兼容 Whisper 带标点及冠词转写输出", () => {
  assert.equal(matchSpokenWord("star", ["Star."]).matched, true);
  assert.equal(matchSpokenWord("starlight", ["Star light!"]).matched, true);
  assert.equal(matchSpokenWord("moon", ["The moon."]).matched, true);
  assert.equal(matchSpokenWord("willow", ["Willows"]).matched, true);
});

test("matchSpokenWord 兼容单字近音与同音拼写变体并拒绝不相关词汇", () => {
  assert.equal(matchSpokenWord("comet", ["Comment."]).matched, true);
  assert.equal(matchSpokenWord("breeze", ["Breathe"]).matched, true);
  assert.equal(matchSpokenWord("brook", ["Broke"]).matched, true);
  assert.equal(matchSpokenWord("brook", ["Brooke!"]).matched, true);
  assert.equal(matchSpokenWord("meadow", ["Medal"]).matched, true);
  assert.equal(matchSpokenWord("clock", ["Cluck"]).matched, true);

  assert.equal(matchSpokenWord("star", ["moon"]).matched, false);
  assert.equal(matchSpokenWord("comet", ["banana"]).matched, false);
  assert.equal(matchSpokenWord("breeze", ["apple"]).matched, false);
  assert.equal(matchSpokenWord("lantern", ["desk"]).matched, false);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createAssembleRun, selectCard, pickTile, undoPick,
  completeCurrent, failCurrent, offerChallenge, goldFor,
} from "./assemble";
import type { WordEntry } from "../types";

const words: WordEntry[] = [
  { id: "a", text: "cat", meaning: "猫" },
  { id: "b", text: "apple", meaning: "苹果" },
  { id: "c", text: "dog", meaning: "狗" },
  { id: "d", text: "banana", meaning: "香蕉" },
];
const challenges: WordEntry[] = [{ id: "x", text: "elephant", meaning: "大象" }];

function pickChars(run: any, chars: string[]) {
  let r = run;
  let outcome = "pending";
  for (const ch of chars) {
    const tile = r.tiles.find((t: any) => t.ch === ch && !r.picked.includes(t.id));
    if (!tile) throw new Error("no tile " + ch);
    const res = pickTile(r, tile.id);
    r = res.run;
    outcome = res.outcome;
  }
  return { run: r, outcome };
}

test("spell 初始手牌 3 张，需先选卡", () => {
  const run = createAssembleRun(words, { variant: "spell", decoys: 3 });
  assert.equal(run.hand.length, 3);
  assert.equal(run.current, null);
});

test("spell 选卡后拼对整词", () => {
  let run = createAssembleRun(words, { variant: "spell", decoys: 3 });
  run = selectCard(run, "a");
  assert.equal(run.current?.wordId, "a");
  const res = pickChars(run, ["c", "a", "t"]);
  assert.equal(res.outcome, "word");
});

test("拼错顺序返回 wrong", () => {
  let run = createAssembleRun(words, { variant: "spell", decoys: 3 });
  run = selectCard(run, "a");
  const res = pickChars(run, ["a", "c", "t"]);
  assert.equal(res.outcome, "wrong");
});

test("撤回移除最后一张", () => {
  let run = createAssembleRun(words, { variant: "spell", decoys: 3 });
  run = selectCard(run, "a");
  run = pickChars(run, ["c"]).run;
  run = undoPick(run);
  assert.equal(run.picked.length, 0);
});

test("失败单位退回队列（最多延后 2 位）", () => {
  let run = createAssembleRun(words, { variant: "spell", decoys: 3 });
  run = selectCard(run, "a");
  run = failCurrent(run);
  assert.ok(run.queue.some((u) => u.wordId === "a"));
});

test("fill 只拼缺失字母（奇数位）", () => {
  let run = createAssembleRun(words, { variant: "fill", decoys: 2 });
  // 自动选中 cat：隐藏 1、3 位 → 缺失 a
  assert.equal(run.current?.text, "cat");
  const res = pickChars(run, ["a"]);
  assert.equal(res.outcome, "word");
});

test("anagram/dictation 自动选中当前词", () => {
  const run = createAssembleRun(words, { variant: "dictation", decoys: 3 });
  assert.equal(run.current?.wordId, "a");
});

test("挑战卡在连击后加入手牌且成功不占词池", () => {
  let run = createAssembleRun(words, { variant: "spell", decoys: 3 }, challenges);
  run = offerChallenge(run);
  assert.ok(run.hand.some((u) => u.challenge));
  run = selectCard(run, "x");
  assert.equal(run.current?.challenge, true);
  run = completeCurrent(run);
  assert.equal(run.queue.some((u) => u.wordId === "x"), false);
});

test("金币按词长", () => {
  const run = createAssembleRun(words, { variant: "spell", decoys: 3 });
  assert.equal(goldFor({ ...run.hand[0], text: "cat" } as any), 1);
  assert.equal(goldFor({ ...run.hand[0], text: "banana" } as any), 2);
  assert.equal(goldFor({ ...run.hand[0], text: "dangerous" } as any), 3);
});

test("干扰字母数量按敌人配置保留到后续单位", () => {
  let run = createAssembleRun(words, { variant: "spell", decoys: 5 });
  run = selectCard(run, "a");
  assert.equal(run.tiles.length, "cat".length + 5);
  run = completeCurrent(run);
  run = selectCard(run, "b");
  assert.equal(run.tiles.length, "apple".length + 5);
});

test("连续失败三次后手牌自动补满，避免无卡可用", () => {
  let run = createAssembleRun(words, { variant: "spell", decoys: 3 });
  const handIds = run.hand.map((u) => u.wordId);
  for (const id of handIds) {
    run = selectCard(run, id);
    assert.ok(run.current);
    run = failCurrent(run);
  }
  assert.equal(run.current, null);
  assert.ok(run.queue.length > 0);
  assert.equal(run.hand.length, 3);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createSequenceRun, selectToken, completeSentence, resetUnit, nextToken, hintUntil,
} from "./sequence";
import type { SequenceUnit } from "./sequence";

const units: SequenceUnit[] = [
  { wordId: "a", text: "I love my family.", meaning: "我爱我的家人。", tokens: ["I", "love", "my", "family"] },
  { wordId: "b", text: "She is my friend.", meaning: "她是我的朋友。", tokens: ["She", "is", "my", "friend"] },
];

test("jigsaw 初始候选项包含全部词块", () => {
  const run = createSequenceRun(units, "jigsaw");
  assert.equal(run.current?.wordId, "a");
  assert.deepEqual([...run.options].sort(), [...units[0].tokens].sort());
});

test("按语序点选，最后一块返回 sentence", () => {
  let run = createSequenceRun(units, "jigsaw");
  let outcome = "pending";
  for (const t of units[0].tokens) {
    const res = selectToken(run, t);
    run = res.run;
    outcome = res.outcome;
  }
  assert.equal(outcome, "sentence");
  assert.equal(nextToken(run), null);
});

test("点错词返回 wrong 且进度不变", () => {
  let run = createSequenceRun(units, "jigsaw");
  run = selectToken(run, "I").run;
  const res = selectToken(run, "family");
  assert.equal(res.outcome, "wrong");
  assert.deepEqual(res.run.built, ["I"]);
});

test("完成一句后进入下一句", () => {
  let run = createSequenceRun(units, "jigsaw");
  for (const t of units[0].tokens) run = selectToken(run, t).run;
  run = completeSentence(run);
  assert.equal(run.current?.wordId, "b");
  assert.deepEqual(run.built, []);
});

test("chain 每步给正确词加 2 个干扰词", () => {
  const run = createSequenceRun(units, "chain");
  assert.equal(run.options.length, 3);
  assert.ok(run.options.includes("I"));
});

test("resetUnit 清零进度", () => {
  let run = createSequenceRun(units, "river");
  run = selectToken(run, "I").run;
  run = resetUnit(run);
  assert.deepEqual(run.built, []);
});

test("sentenceRain 与 jigsaw 同一校验", () => {
  let run = createSequenceRun(units, "sentenceRain");
  const res = selectToken(run, "love");
  assert.equal(res.outcome, "wrong");
  run = selectToken(run, "I").run;
  assert.deepEqual(run.built, ["I"]);
});

test("提示时间窗", () => {
  const run = hintUntil(createSequenceRun(units, "jigsaw"), 1500, 1000);
  assert.equal(run.hintUntilMs, 2500);
});

test("重复词块按多重集逐个移除", () => {
  const dup: SequenceUnit[] = [
    { wordId: "c", text: "go go home.", meaning: "回家吧回家吧。", tokens: ["go", "go", "home"] },
  ];
  let run = createSequenceRun(dup, "jigsaw");
  assert.equal(run.options.filter((t) => t === "go").length, 2);
  run = selectToken(run, "go").run;
  assert.equal(run.options.filter((t) => t === "go").length, 1);
  run = selectToken(run, "go").run;
  assert.equal(run.options.filter((t) => t === "go").length, 0);
  assert.deepEqual(run.options, ["home"]);
});

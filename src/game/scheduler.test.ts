import { test } from "node:test";
import assert from "node:assert/strict";
import { orderWords } from "./scheduler";

const now = new Date("2026-12-04T12:00:00Z");
const words = [
  { id: "new1", frequency: 10 },
  { id: "due2", frequency: 1 },
  { id: "due1", frequency: 2 },
  { id: "later", frequency: 3 },
  { id: "new2", frequency: 5 },
];

test("到期 → 已学 → 新词", () => {
  const progress = [
    { wordId: "due2", due: new Date("2026-12-03T00:00:00Z"), reps: 2, wrongCount: 0 },
    { wordId: "due1", due: new Date("2026-12-04T00:00:00Z"), reps: 1, wrongCount: 1 },
    { wordId: "later", due: new Date("2026-12-10T00:00:00Z"), reps: 2, wrongCount: 3 },
  ];
  const ordered = orderWords(words, progress, now).map((w) => w.id);
  assert.deepEqual(ordered, ["due2", "due1", "later", "new2", "new1"]);
});

test("同层内错词多者优先", () => {
  const progress = [
    { wordId: "due2", due: new Date("2026-12-03T00:00:00Z"), reps: 2, wrongCount: 5 },
    { wordId: "due1", due: new Date("2026-12-03T00:00:00Z"), reps: 1, wrongCount: 1 },
  ];
  const ordered = orderWords([words[2], words[1]], progress, now).map((w) => w.id);
  assert.deepEqual(ordered, ["due2", "due1"]);
});

test("due 恰为 now 视为到期（tier 0）", () => {
  const progress = [
    { wordId: "due1", due: new Date(now.getTime()), reps: 1, wrongCount: 0 },
    { wordId: "later", due: new Date("2026-12-10T00:00:00Z"), reps: 1, wrongCount: 0 },
  ];
  const ordered = orderWords([words[3], words[0], words[2]], progress, now).map((w) => w.id);
  assert.deepEqual(ordered, ["due1", "later", "new1"]);
});

test("新词无 frequency 排在有 frequency 的新词之后", () => {
  const ordered = orderWords(
    [{ id: "noFreq" }, { id: "freq5", frequency: 5 }, { id: "freq1", frequency: 1 }],
    [],
    now,
  ).map((w) => w.id);
  assert.deepEqual(ordered, ["freq1", "freq5", "noFreq"]);
});

test("已学未到期：错词多者优先（输入正序）", () => {
  const progress = [
    { wordId: "laterA", due: new Date("2026-12-10T00:00:00Z"), reps: 2, wrongCount: 1 },
    { wordId: "laterB", due: new Date("2026-12-10T00:00:00Z"), reps: 2, wrongCount: 4 },
  ];
  const ordered = orderWords(
    [{ id: "laterA", frequency: 1 }, { id: "laterB", frequency: 2 }],
    progress,
    now,
  ).map((w) => w.id);
  assert.deepEqual(ordered, ["laterB", "laterA"]);
});

test("已学未到期：错词多者优先（输入逆序）", () => {
  const progress = [
    { wordId: "laterA", due: new Date("2026-12-10T00:00:00Z"), reps: 2, wrongCount: 1 },
    { wordId: "laterB", due: new Date("2026-12-10T00:00:00Z"), reps: 2, wrongCount: 4 },
  ];
  const ordered = orderWords(
    [{ id: "laterB", frequency: 2 }, { id: "laterA", frequency: 1 }],
    progress,
    now,
  ).map((w) => w.id);
  assert.deepEqual(ordered, ["laterB", "laterA"]);
});
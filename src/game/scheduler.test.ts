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
  const ordered = orderWords([words[1], words[2]], progress, now).map((w) => w.id);
  assert.deepEqual(ordered, ["due2", "due1"]);
});
import { test } from "node:test";
import assert from "node:assert/strict";
import { petBattleKit } from "../../lib/battle";

const pet = (level: number, mood = 50) => ({ species: "fox", name: "小语", level, mood });

test("Lv1：护盾 1 次、无灵光、无时缓", () => {
  const kit = petBattleKit(pet(1));
  assert.equal(kit.extraHearts, 0);
  assert.equal(kit.shield, 1);
  assert.equal(kit.hint, 0);
  assert.equal(kit.slow, 0);
});

test("Lv3：灵光 1 次；心情 ≥80 额外 +1", () => {
  assert.equal(petBattleKit(pet(3, 50)).hint, 1);
  assert.equal(petBattleKit(pet(3, 80)).hint, 2);
});

test("Lv4 额外生命，Lv5 解锁时缓", () => {
  assert.equal(petBattleKit(pet(4)).extraHearts, 1);
  assert.equal(petBattleKit(pet(5)).slow, 1);
});

test("hints 与 hint 保持一致（旧组件兼容）", () => {
  const kit = petBattleKit(pet(3, 80));
  assert.equal(kit.hints, kit.hint);
});
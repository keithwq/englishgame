import { test } from "node:test";
import assert from "node:assert/strict";
import { MINIGAME_DEFS, BATCH1_MINIGAMES } from "./minigames";
import { ENEMIES } from "./enemies";

test("共 32 种玩法且 key 唯一", () => {
  const keys = Object.keys(MINIGAME_DEFS);
  assert.equal(keys.length, 32);
  assert.equal(new Set(keys).size, 32);
});

test("第一批 8 种且引擎正确", () => {
  assert.deepEqual(BATCH1_MINIGAMES.sort(), [
    "anagram", "chain", "dictation", "fill", "jigsaw", "river", "sentenceRain", "spell",
  ].sort());
  assert.equal(MINIGAME_DEFS.spell.engine, "assemble");
  assert.equal(MINIGAME_DEFS.jigsaw.engine, "sequence");
  assert.equal(MINIGAME_DEFS.jigsaw.unit, "sentence");
  assert.equal(MINIGAME_DEFS.spell.batch, 1);
  assert.equal(MINIGAME_DEFS.snake.batch, 3);
});

test("每种玩法都有名称、图标、一句话提示", () => {
  for (const def of Object.values(MINIGAME_DEFS)) {
    assert.ok(def.name.length > 0);
    assert.ok(def.icon.length > 0);
    assert.ok(def.hint.length >= 8);
  }
});

test("敌人图鉴含 5 种且规则齐全", () => {
  assert.equal(Object.keys(ENEMIES).length, 5);
  for (const e of Object.values(ENEMIES)) {
    assert.ok(e.baseTimeSec > 0);
    assert.ok(e.timeScale > 0);
    assert.ok(e.chargeIntervalMs >= 8000);
    assert.ok(["hide", "shuffle", "consume"].includes(e.hazard));
  }
});
import { test } from "node:test";
import assert from "node:assert/strict";
import { enemyHpFor, starsFor, spellTimeSec, spellGold, isCrit, battleRewards } from "./rewards";

test("敌人血量=单位数，至少 1", () => {
  assert.equal(enemyHpFor(10), 10);
  assert.equal(enemyHpFor(0), 1);
});

test("星级按剩余生命", () => {
  assert.equal(starsFor(3, 3, true), 3);
  assert.equal(starsFor(2, 3, true), 2);
  assert.equal(starsFor(1, 3, true), 1);
  assert.equal(starsFor(0, 3, true), 0);
  assert.equal(starsFor(3, 3, false), 0);
});

test("词长时间三档并支持敌人缩放", () => {
  assert.equal(spellTimeSec(4), 18);
  assert.equal(spellTimeSec(7), 24);
  assert.equal(spellTimeSec(10), 32);
  assert.equal(spellTimeSec(10, 0.8), 26); // 32*0.8=25.6 → round 26
});

test("词长金币三档", () => {
  assert.equal(spellGold(4), 1);
  assert.equal(spellGold(7), 2);
  assert.equal(spellGold(10), 3);
});

test("剩余时间过半为暴击", () => {
  assert.equal(isCrit(6000, 10000), true);
  assert.equal(isCrit(5000, 10000), false);
});

test("结算奖励：失败只给少量 XP，胜利按星级", () => {
  assert.deepEqual(battleRewards(4, 0, false, 3), { xp: 12, coins: 3, petExp: 5 });
  assert.deepEqual(battleRewards(8, 3, true, 6), { xp: 8 * 8 + 45, coins: 16 + 15 + 6, petExp: 45 });
});
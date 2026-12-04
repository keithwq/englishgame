import { test } from "node:test";
import assert from "node:assert/strict";
import { createBattleState, castCorrect, castWrong, useSkill, tick, castChallengeSuccess } from "./battle";

const base = () => createBattleState({ maxHearts: 3, enemyHp: 10, shield: 1, hint: 1, slow: 1, chargeIntervalMs: 12000 });

test("初始状态", () => {
  const s = base();
  assert.equal(s.phase, "playing");
  assert.equal(s.hearts, 3);
  assert.equal(s.enemyHp, 10);
  assert.deepEqual(s.skills, { shield: 1, hint: 1, slow: 1 });
});

test("拼对：敌人扣血、连击与金币累加", () => {
  const s = castCorrect(base(), 2);
  assert.equal(s.enemyHp, 9);
  assert.equal(s.combo, 1);
  assert.equal(s.gold, 2);
  assert.equal(s.chargeMs, 0);
});

test("三连击触发合击：+2 金币并晕眩 2 秒", () => {
  let s = base();
  s = castCorrect(s, 1);
  s = castCorrect(s, 1);
  s = castCorrect(s, 1);
  assert.equal(s.combo, 3);
  assert.equal(s.gold, 5); // 1+1+1 + 2 合击
  assert.equal(s.stunMs, 2000);
});

test("敌人血量归零即通关", () => {
  let s = createBattleState({ maxHearts: 3, enemyHp: 1, shield: 0, hint: 0, slow: 0, chargeIntervalMs: 12000 });
  s = castCorrect(s, 1);
  assert.equal(s.phase, "cleared");
});

test("护盾挡下一次失误后消耗", () => {
  let s = base();
  s = useSkill(s, "shield");
  assert.equal(s.shieldActive, true);
  assert.equal(s.skills.shield, 0);
  s = castWrong(s);
  assert.equal(s.hearts, 3);
  assert.equal(s.shieldActive, false);
  s = castWrong(s);
  assert.equal(s.hearts, 2);
  assert.equal(s.combo, 0);
});

test("生命归零判负", () => {
  let s = createBattleState({ maxHearts: 1, enemyHp: 5, shield: 0, hint: 0, slow: 0, chargeIntervalMs: 12000 });
  s = castWrong(s);
  assert.equal(s.phase, "failed");
});

test("技能次数用完不可再用", () => {
  let s = base();
  s = useSkill(s, "slow");
  assert.equal(s.skills.slow, 0);
  const again = useSkill(s, "slow");
  assert.equal(again, s);
});

test("蓄力：12 秒进屋预警，5 秒后触发干扰", () => {
  let s = base();
  s = tick(s, 12000);
  assert.equal(s.chargePhase, "charging");
  s = tick(s, 5000);
  assert.equal(s.chargePhase, "idle");
  assert.equal(s.hazardSeq, 1);
});

test("晕眩期间蓄力暂停", () => {
  let s = base();
  s = tick(s, 6000);
  s = { ...s, stunMs: 2000 };
  s = tick(s, 2000);
  assert.equal(s.chargeMs, 6000);
});

test("挑战词成功：+5 金币、晕眩 3 秒、不扣敌血", () => {
  const s = castChallengeSuccess(base());
  assert.equal(s.enemyHp, 10);
  assert.equal(s.gold, 5);
  assert.equal(s.stunMs, 3000);
  assert.equal(s.combo, 1);
});
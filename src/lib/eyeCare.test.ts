import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addEyeCareSnoozeMinutes,
  generateParentMathChallenge,
  getEyeCareSnoozedMinutes,
  normalizeEyeCareLimit,
  shouldShowEyeCareReminder,
  verifyParentMathAnswer,
} from "./eyeCare";

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const prev = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, String(v)),
      removeItem: (k: string) => void store.delete(k),
    },
  };
  return () => {
    if (prev === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prev;
    }
  };
}

test("shouldShowEyeCareReminder 精确判断当日累计学习时长与家长延时阈值", () => {
  assert.equal(normalizeEyeCareLimit(15), 15);
  assert.equal(normalizeEyeCareLimit(99), 0);

  // 关闭护眼提醒时不触发
  assert.equal(
    shouldShowEyeCareReminder({
      limitMinutes: 0,
      todayStudySeconds: 3600,
      snoozedMinutes: 0,
    }),
    false,
  );

  // 15 分钟未到不触发，达到 900s 触发
  assert.equal(
    shouldShowEyeCareReminder({
      limitMinutes: 15,
      todayStudySeconds: 899,
      snoozedMinutes: 0,
    }),
    false,
  );
  assert.equal(
    shouldShowEyeCareReminder({
      limitMinutes: 15,
      todayStudySeconds: 900,
      snoozedMinutes: 0,
    }),
    true,
  );

  // 家长延时 +10 分钟后（25 分钟 = 1500s）不再触发，直到超过 1500s
  assert.equal(
    shouldShowEyeCareReminder({
      limitMinutes: 15,
      todayStudySeconds: 1200,
      snoozedMinutes: 10,
    }),
    false,
  );
  assert.equal(
    shouldShowEyeCareReminder({
      limitMinutes: 15,
      todayStudySeconds: 1500,
      snoozedMinutes: 10,
    }),
    true,
  );
});

test("家长算术验证与按日期隔离的延时持久化", () => {
  const ch = generateParentMathChallenge(42);
  assert.ok(ch.prompt.includes("+"));
  assert.equal(verifyParentMathAnswer(String(ch.answer), ch.answer), true);
  assert.equal(verifyParentMathAnswer(String(ch.answer + 1), ch.answer), false);
  assert.equal(verifyParentMathAnswer("abc", ch.answer), false);

  const restore = installMockLocalStorage();
  try {
    assert.equal(getEyeCareSnoozedMinutes("2026-12-08"), 0);
    assert.equal(addEyeCareSnoozeMinutes(10, "2026-12-08"), 10);
    assert.equal(addEyeCareSnoozeMinutes(10, "2026-12-08"), 20);
    assert.equal(getEyeCareSnoozedMinutes("2026-12-08"), 20);
    // 跨日自动归零
    assert.equal(getEyeCareSnoozedMinutes("2026-12-09"), 0);
  } finally {
    restore();
  }
});

import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildWeeklyStudyReport,
  computeSessionDurationSec,
  encodeSessionAttribution,
  parseSessionAttribution,
  shouldShowGuestBindPrompt,
} from "./studyReport";

test("encodeSessionAttribution 与 parseSessionAttribution 准确编码并兼容历史字段", () => {
  const encoded = encodeSessionAttribution("daily_trial", 2, 3);
  assert.equal(encoded, "daily_trial|w:2|t:3");
  assert.deepEqual(parseSessionAttribution(encoded), {
    mode: "daily_trial",
    wrongCount: 2,
    timeoutCount: 3,
  });

  // 负值与小数应归零取整
  assert.equal(encodeSessionAttribution("story", -1, 1.8), "story|w:0|t:2");

  // 兼容旧数据与空值
  assert.deepEqual(parseSessionAttribution(null), {
    mode: "story",
    wrongCount: 0,
    timeoutCount: 0,
  });
  assert.deepEqual(parseSessionAttribution("boss_legacy"), {
    mode: "boss_legacy",
    wrongCount: 0,
    timeoutCount: 0,
  });
});

test("computeSessionDurationSec 计算合法学习时长并防止异常值污染", () => {
  const start = new Date("2026-12-07T10:00:00Z");
  assert.equal(computeSessionDurationSec(start, new Date("2026-12-07T10:02:30Z")), 150);
  assert.equal(computeSessionDurationSec(start, null), 0);
  assert.equal(computeSessionDurationSec(start, new Date("2026-12-07T09:59:00Z")), 0);
  assert.equal(computeSessionDurationSec(start, new Date("2026-12-07T18:00:00Z")), 7200);
});

test("buildWeeklyStudyReport 区分选错与超时受击并产出针对性家长建议", () => {
  const todayStart = new Date("2026-12-07T00:00:00Z");

  // 场景 1：超时受击占主导
  const timeoutHeavy = buildWeeklyStudyReport({
    todayStart,
    sessions: [
      {
        type: "adventure",
        startedAt: new Date("2026-12-07T08:00:00Z"),
        endedAt: new Date("2026-12-07T08:03:00Z"),
        correct: 4,
        total: 5,
        minigame: encodeSessionAttribution("story", 1, 3),
      },
      {
        type: "daily_trial",
        startedAt: new Date("2026-12-05T09:00:00Z"),
        endedAt: new Date("2026-12-05T09:04:00Z"),
        correct: 5,
        total: 6,
        minigame: encodeSessionAttribution("daily_trial", 0, 2),
      },
    ],
    weeklyNewWords: 8,
    weeklyReviewedWords: 11,
    weeklyClearedWeakWords: 2,
  });

  assert.equal(timeoutHeavy.todayMinutes, 3);
  assert.equal(timeoutHeavy.weekMinutes, 7);
  assert.equal(timeoutHeavy.todaySessions, 1);
  assert.equal(timeoutHeavy.weekSessions, 2);
  assert.equal(timeoutHeavy.answerWrongCount, 1);
  assert.equal(timeoutHeavy.timeoutCount, 5);
  assert.equal(timeoutHeavy.accuracyPct, 82);
  assert.ok(timeoutHeavy.parentTip.includes("超时"));

  // 场景 2：选错/拼错占主导
  const wrongHeavy = buildWeeklyStudyReport({
    todayStart,
    sessions: [
      {
        type: "adventure",
        startedAt: new Date("2026-12-07T08:00:00Z"),
        endedAt: new Date("2026-12-07T08:00:40Z"),
        correct: 2,
        total: 5,
        minigame: encodeSessionAttribution("story", 4, 0),
      },
    ],
    weeklyNewWords: 5,
    weeklyReviewedWords: 5,
    weeklyClearedWeakWords: 0,
  });
  assert.equal(wrongHeavy.todayMinutes, 1);
  assert.equal(wrongHeavy.answerWrongCount, 4);
  assert.equal(wrongHeavy.timeoutCount, 0);
  assert.ok(wrongHeavy.parentTip.includes("错词特训"));

  // 场景 3：本周暂无记录
  const empty = buildWeeklyStudyReport({
    todayStart,
    sessions: [],
    weeklyNewWords: 0,
    weeklyReviewedWords: 0,
    weeklyClearedWeakWords: 0,
  });
  assert.equal(empty.todayMinutes, 0);
  assert.equal(empty.weekMinutes, 0);
  assert.ok(empty.parentTip.includes("首场"));
});

test("shouldShowGuestBindPrompt 仅对有进度或金币>=50的游客展示绑定防丢提示", () => {
  assert.equal(shouldShowGuestBindPrompt({ isGuest: false, clearedStages: 3, coins: 200 }), false);
  assert.equal(shouldShowGuestBindPrompt({ isGuest: true, clearedStages: 0, coins: 30 }), false);
  assert.equal(shouldShowGuestBindPrompt({ isGuest: true, clearedStages: 1, coins: 20 }), true);
  assert.equal(shouldShowGuestBindPrompt({ isGuest: true, clearedStages: 0, coins: 50 }), true);
});

test("所有受保护的 (app) 子页获取 user 后均显式判空 redirect 而不使用非空断言", () => {
  const protectedPages = [
    "src/app/(app)/play/page.tsx",
    "src/app/(app)/collection/page.tsx",
    "src/app/(app)/pet/page.tsx",
    "src/app/(app)/profile/page.tsx",
    "src/app/(app)/onboarding/page.tsx",
  ];
  for (const rel of protectedPages) {
    const src = fs.readFileSync(path.join(process.cwd(), rel), "utf8");
    assert.equal(
      /\(\s*await\s+getCurrentUser\(\)\s*\)!/.test(src),
      false,
      `${rel} 不应使用 (await getCurrentUser())! 非空断言`,
    );
    assert.ok(
      /if\s*\(\s*!user\s*\)\s*redirect\(\s*["']\/login["']\s*\)/.test(src),
      `${rel} 应在访问 user 属性前显式 if (!user) redirect("/login")`,
    );
  }
});

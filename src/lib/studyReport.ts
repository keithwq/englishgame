// 纯领域层：家长极简学习周报统计与失误归因（选错拼错 vs 超时受击）

export type SessionAttribution = {
  mode: string;
  wrongCount: number;
  timeoutCount: number;
};

export type StudySessionSample = {
  type: string;
  startedAt: Date;
  endedAt: Date | null;
  correct: number;
  total: number;
  minigame: string | null;
};

export type WeeklyStudyReport = {
  todayMinutes: number;
  weekMinutes: number;
  todaySessions: number;
  weekSessions: number;
  weeklyNewWords: number;
  weeklyReviewedWords: number;
  weeklyClearedWeakWords: number;
  answerWrongCount: number;
  timeoutCount: number;
  accuracyPct: number;
  parentTip: string;
};

const MAX_SESSION_DURATION_SEC = 7200;

/** 将对局模式与失误归因无损编码到既有 StudySession.minigame 字段，无需变更数据库结构 */
export function encodeSessionAttribution(
  mode: string,
  wrongCount: number,
  timeoutCount: number,
): string {
  const safeMode = (mode || "story").replace(/[^a-z0-9_-]/gi, "_").slice(0, 32) || "story";
  const w = Math.max(0, Math.round(Number.isFinite(wrongCount) ? wrongCount : 0));
  const t = Math.max(0, Math.round(Number.isFinite(timeoutCount) ? timeoutCount : 0));
  return `${safeMode}|w:${w}|t:${t}`;
}

/** 解析 StudySession.minigame 中的失误归因，向下兼容旧格式与空值 */
export function parseSessionAttribution(minigame: string | null | undefined): SessionAttribution {
  if (!minigame) {
    return { mode: "story", wrongCount: 0, timeoutCount: 0 };
  }
  const match = minigame.match(/^([^|]+)\|w:(\d+)\|t:(\d+)$/);
  if (!match) {
    return { mode: minigame, wrongCount: 0, timeoutCount: 0 };
  }
  return {
    mode: match[1] || "story",
    wrongCount: Number.parseInt(match[2], 10) || 0,
    timeoutCount: Number.parseInt(match[3], 10) || 0,
  };
}

export function computeSessionDurationSec(startedAt: Date, endedAt: Date | null): number {
  if (!endedAt) return 0;
  const diffSec = Math.round((endedAt.getTime() - startedAt.getTime()) / 1000);
  if (!Number.isFinite(diffSec) || diffSec <= 0) return 0;
  return Math.min(MAX_SESSION_DURATION_SEC, diffSec);
}

function secondsToDisplayMinutes(totalSec: number): number {
  if (totalSec <= 0) return 0;
  return Math.max(1, Math.round(totalSec / 60));
}

export function buildWeeklyStudyReport(params: {
  sessions: StudySessionSample[];
  todayStart: Date;
  weeklyNewWords: number;
  weeklyReviewedWords: number;
  weeklyClearedWeakWords: number;
}): WeeklyStudyReport {
  const { sessions, todayStart, weeklyNewWords, weeklyReviewedWords, weeklyClearedWeakWords } =
    params;

  let todaySec = 0;
  let weekSec = 0;
  let todaySessions = 0;
  let totalCorrect = 0;
  let totalQuestions = 0;
  let answerWrongCount = 0;
  let timeoutCount = 0;

  for (const s of sessions) {
    const dur = computeSessionDurationSec(s.startedAt, s.endedAt);
    weekSec += dur;
    const sessionEnd = s.endedAt ?? s.startedAt;
    if (sessionEnd.getTime() >= todayStart.getTime()) {
      todaySec += dur;
      todaySessions += 1;
    }
    totalCorrect += Math.max(0, s.correct);
    totalQuestions += Math.max(0, s.total);
    const attr = parseSessionAttribution(s.minigame);
    answerWrongCount += attr.wrongCount;
    timeoutCount += attr.timeoutCount;
  }

  const weekSessions = sessions.length;
  const accuracyPct =
    totalQuestions > 0 ? Math.min(100, Math.round((totalCorrect / totalQuestions) * 100)) : 0;

  let parentTip: string;
  if (weekSessions === 0) {
    parentTip = "完成首场关卡或今日词灵试炼后，这里会自动统计每日学习时长与失误归因。";
  } else if (timeoutCount > answerWrongCount && timeoutCount >= 2) {
    parentTip =
      "近 7 天失误以读题超时为主，而非单词不会；建议先听英文朗读再作答，低龄宝宝可切换 3–6 岁无压启蒙档。";
  } else if (answerWrongCount >= 3) {
    parentTip =
      "近期选错/拼错集中在少数难点词，建议点下方「待收服词灵」做 1 轮错词特训，并在设置中开启「隐藏中文线索」强化语境记忆。";
  } else {
    parentTip =
      "本周学习节奏与正确率都很稳健，建议每天保持 1 轮「今日词灵试炼」巩固 FSRS 到期词汇。";
  }

  return {
    todayMinutes: secondsToDisplayMinutes(todaySec),
    weekMinutes: secondsToDisplayMinutes(weekSec),
    todaySessions,
    weekSessions,
    weeklyNewWords: Math.max(0, weeklyNewWords),
    weeklyReviewedWords: Math.max(0, weeklyReviewedWords),
    weeklyClearedWeakWords: Math.max(0, weeklyClearedWeakWords),
    answerWrongCount,
    timeoutCount,
    accuracyPct,
    parentTip,
  };
}

/** 游客已通关至少 1 关或金币 >= 50 时，展示温和的账号绑定防丢提醒 */
export function shouldShowGuestBindPrompt(params: {
  isGuest: boolean;
  clearedStages: number;
  coins: number;
}): boolean {
  if (!params.isGuest) return false;
  return params.clearedStages >= 1 || params.coins >= 50;
}

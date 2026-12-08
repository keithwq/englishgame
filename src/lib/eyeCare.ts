export type EyeCareLimitMinutes = 0 | 15 | 20 | 30;

export const EYE_CARE_OPTIONS: {
  minutes: EyeCareLimitMinutes;
  label: string;
  shortLabel: string;
}[] = [
  { minutes: 0, label: "关闭", shortLabel: "关闭" },
  { minutes: 15, label: "15 分钟", shortLabel: "15分" },
  { minutes: 20, label: "20 分钟", shortLabel: "20分" },
  { minutes: 30, label: "30 分钟", shortLabel: "30分" },
];

const SNOOZE_STORAGE_KEY = "game.eyecare.snooze.v1";

export function normalizeEyeCareLimit(raw: unknown): EyeCareLimitMinutes {
  if (raw === 15 || raw === 20 || raw === 30) return raw;
  return 0;
}

export function getLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getEyeCareSnoozedMinutes(
  dateKey: string = getLocalDateKey(),
): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(SNOOZE_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date?: string; snoozedMinutes?: number };
    if (parsed.date !== dateKey) return 0;
    const val = Number(parsed.snoozedMinutes);
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

export function addEyeCareSnoozeMinutes(
  deltaMinutes: number = 10,
  dateKey: string = getLocalDateKey(),
): number {
  const current = getEyeCareSnoozedMinutes(dateKey);
  const next = Math.max(0, current + Math.max(1, Math.floor(deltaMinutes)));
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        SNOOZE_STORAGE_KEY,
        JSON.stringify({ date: dateKey, snoozedMinutes: next }),
      );
    } catch {
      /* ignore */
    }
  }
  return next;
}

export function shouldShowEyeCareReminder(params: {
  limitMinutes: EyeCareLimitMinutes;
  todayStudySeconds: number;
  snoozedMinutes: number;
}): boolean {
  if (params.limitMinutes <= 0) return false;
  const effectiveThresholdSec =
    (params.limitMinutes + Math.max(0, params.snoozedMinutes)) * 60;
  return params.todayStudySeconds >= effectiveThresholdSec;
}

export function generateParentMathChallenge(seed?: number): {
  prompt: string;
  answer: number;
} {
  const rand =
    typeof seed === "number"
      ? Math.abs(Math.sin(seed) * 10_000) % 1
      : Math.random();
  const a = 12 + Math.floor(rand * 17);
  const b = 6 + Math.floor(((rand * 7) % 1) * 13);
  return {
    prompt: `${a} + ${b} = ?`,
    answer: a + b,
  };
}

export function verifyParentMathAnswer(input: string, expected: number): boolean {
  const trimmed = input.trim();
  if (!/^\d+$/.test(trimmed)) return false;
  return Number.parseInt(trimmed, 10) === expected;
}

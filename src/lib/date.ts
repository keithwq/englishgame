// 日期工具：统一用服务器本地时区的 "YYYY-MM-DD" 表示"学习日"，用于连续打卡。

export function dateStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDateStr(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

// 两个日期之间的"日历天数"差（b - a），忽略时分秒
export function dayDiff(a: Date, b: Date): number {
  const ms = 1000 * 60 * 60 * 24;
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.floor((ub - ua) / ms);
}

export function addDays(d: Date, days: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + days);
  return r;
}

// 最近 N 天的日期标签（含今天），从旧到新
export function lastNDaysLabels(n: number): string[] {
  const out: string[] = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    out.push(dateStr(addDays(today, -i)));
  }
  return out;
}

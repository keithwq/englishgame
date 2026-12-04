export type ProgressLite = {
  wordId: string;
  due: Date;
  reps: number;
  wrongCount: number;
};

export function orderWords<T extends { id: string; frequency?: number }>(
  words: T[],
  progress: ProgressLite[],
  now: Date,
): T[] {
  const byId = new Map(progress.map((p) => [p.wordId, p]));
  const tier = (w: T): number => {
    const p = byId.get(w.id);
    if (!p) return 2;
    return p.due.getTime() <= now.getTime() ? 0 : 1;
  };
  return [...words].sort((a, b) => {
    const ta = tier(a);
    const tb = tier(b);
    if (ta !== tb) return ta - tb;
    const pa = byId.get(a.id);
    const pb = byId.get(b.id);
    if (ta === 0) {
      const byDue = pa!.due.getTime() - pb!.due.getTime();
      return byDue !== 0 ? byDue : pb!.wrongCount - pa!.wrongCount;
    }
    if (ta === 1) return (pb?.wrongCount ?? 0) - (pa?.wrongCount ?? 0);
    return (a.frequency ?? 9999) - (b.frequency ?? 9999);
  });
}
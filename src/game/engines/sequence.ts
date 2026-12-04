export type SequenceVariant = "jigsaw" | "chain" | "river" | "sentenceRain";

export type SequenceUnit = {
  wordId: string;
  text: string;
  meaning: string;
  tokens: string[];
};

export type SequenceRun = {
  variant: SequenceVariant;
  queue: SequenceUnit[];
  current: SequenceUnit | null;
  built: string[];
  options: string[];
  hintUntilMs: number;
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function optionsFor(
  unit: SequenceUnit, variant: SequenceVariant, built: number, rest: SequenceUnit[],
): string[] {
  if (variant !== "chain") return shuffle(unit.tokens).filter((t) => !built || true);
  const correct = unit.tokens[built];
  const pool = rest.flatMap((u) => u.tokens).filter((t) => t !== correct);
  const decoys = [...new Set(pool)].slice(0, 2);
  return shuffle([correct, ...decoys]);
}

function startUnit(run: SequenceRun, unit: SequenceUnit): SequenceRun {
  return {
    ...run,
    current: unit,
    built: [],
    options: optionsFor(unit, run.variant, 0, run.queue),
    hintUntilMs: 0,
  };
}

export function createSequenceRun(units: SequenceUnit[], variant: SequenceVariant): SequenceRun {
  if (units.length === 0) {
    return { variant, queue: [], current: null, built: [], options: [], hintUntilMs: 0 };
  }
  const [first, ...rest] = units;
  const run: SequenceRun = { variant, queue: rest, current: null, built: [], options: [], hintUntilMs: 0 };
  return startUnit(run, first);
}

export function nextToken(run: SequenceRun): string | null {
  if (!run.current) return null;
  return run.current.tokens[run.built.length] ?? null;
}

export function selectToken(run: SequenceRun, token: string): { run: SequenceRun; outcome: "pending" | "sentence" | "wrong" } {
  if (!run.current) return { run, outcome: "pending" };
  const expected = nextToken(run);
  if (token !== expected) return { run, outcome: "wrong" };
  const built = [...run.built, token];
  if (built.length === run.current.tokens.length) {
    return { run: { ...run, built }, outcome: "sentence" };
  }
  const at = run.options.indexOf(token);
  const options =
    run.variant === "chain"
      ? optionsFor(run.current, "chain", built.length, run.queue)
      : at >= 0
        ? [...run.options.slice(0, at), ...run.options.slice(at + 1)]
        : [...run.options];
  return { run: { ...run, built, options }, outcome: "pending" };
}

export function completeSentence(run: SequenceRun): SequenceRun {
  if (run.queue.length === 0) {
    return { ...run, current: null, built: [], options: [] };
  }
  const [next, ...rest] = run.queue;
  return startUnit({ ...run, queue: rest }, next);
}

export function resetUnit(run: SequenceRun): SequenceRun {
  if (!run.current) return run;
  return startUnit({ ...run }, run.current);
}

export function hintUntil(run: SequenceRun, ms: number, now: number): SequenceRun {
  return { ...run, hintUntilMs: now + ms };
}

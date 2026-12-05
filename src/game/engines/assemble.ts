import type { WordEntry } from "../types";
import { spellGold } from "../core/rewards";

export type AssembleVariant = "spell" | "fill" | "anagram" | "dictation";
export type Tile = { id: number; ch: string };
export type AssembleUnit = { wordId: string; text: string; meaning: string; challenge: boolean };

export type AssembleRun = {
  variant: AssembleVariant;
  decoys: number;
  queue: AssembleUnit[];
  hand: AssembleUnit[];
  challengeQueue: AssembleUnit[];
  current: AssembleUnit | null;
  holes: number[];
  tiles: Tile[];
  picked: number[];
  hintUntilMs: number;
};

const ALPHA = "abcdefghijklmnopqrstuvwxyz".split("");

function normalize(text: string) {
  return text.toLowerCase().replace(/[^a-z]/g, "");
}

function toUnit(w: WordEntry, challenge = false): AssembleUnit {
  return { wordId: w.id, text: w.text, meaning: w.meaning, challenge };
}

function holesFor(text: string): number[] {
  const len = text.length;
  if (len <= 1) return [0];
  const holes: number[] = [];
  for (let i = 1; i < len; i += 2) holes.push(i);
  return holes;
}

function buildTiles(letters: string[], decoys: number): Tile[] {
  const extra: string[] = [];
  const shuffled = [...ALPHA].sort(() => Math.random() - 0.5);
  for (const ch of shuffled) {
    if (extra.length >= decoys) break;
    if (!letters.includes(ch)) extra.push(ch);
  }
  return [...letters, ...extra]
    .map((ch, id) => ({ id, ch }))
    .sort(() => Math.random() - 0.5);
}

function startUnit(run: AssembleRun, unit: AssembleUnit, decoys: number): AssembleRun {
  const norm = normalize(unit.text);
  const letters = norm.split("");
  const holes = run.variant === "fill" ? holesFor(norm) : [];
  const expected = holes.length > 0 ? holes.map((i) => letters[i]) : letters;
  return {
    ...run,
    current: unit,
    holes,
    picked: [],
    tiles: buildTiles(expected, decoys),
    hintUntilMs: 0,
  };
}

export function createAssembleRun(
  words: WordEntry[],
  opts: { variant: AssembleVariant; decoys: number },
  challengeWords: WordEntry[] = [],
): AssembleRun {
  const queue = words.map((w) => toUnit(w));
  const challengeQueue = challengeWords.map((w) => toUnit(w, true));
  let run: AssembleRun = {
    variant: opts.variant,
    decoys: opts.decoys,
    queue,
    hand: [],
    challengeQueue,
    current: null,
    holes: [],
    tiles: [],
    picked: [],
    hintUntilMs: 0,
  };
  if (opts.variant === "spell") {
    run.hand = run.queue.slice(0, 3);
    run.queue = run.queue.slice(3);
    return run;
  }
  if (run.queue.length === 0) return run;
  return startUnit({ ...run, queue: run.queue.slice(1) }, run.queue[0], opts.decoys);
}

export function selectCard(run: AssembleRun, wordId: string): AssembleRun {
  if (run.variant !== "spell" || run.current) return run;
  const unit = run.hand.find((u) => u.wordId === wordId);
  if (!unit) return run;
  const hand = run.hand.filter((u) => u.wordId !== wordId);
  return startUnit({ ...run, hand }, unit, run.decoys);
}

export function pickTile(run: AssembleRun, tileId: number): { run: AssembleRun; outcome: "pending" | "word" | "wrong" } {
  if (!run.current) return { run, outcome: "pending" };
  if (run.picked.includes(tileId)) return { run, outcome: "pending" };
  const tile = run.tiles.find((t) => t.id === tileId);
  if (!tile) return { run, outcome: "pending" };
  const picked = [...run.picked, tileId];
  const norm = normalize(run.current.text);
  const expected = run.holes.length > 0 ? run.holes.map((i) => norm[i]) : norm.split("");
  if (picked.length < expected.length) return { run: { ...run, picked }, outcome: "pending" };
  const guess = picked.map((id) => run.tiles.find((t) => t.id === id)!.ch).join("");
  return { run: { ...run, picked }, outcome: guess === expected.join("") ? "word" : "wrong" };
}

export function undoPick(run: AssembleRun): AssembleRun {
  if (run.picked.length === 0) return run;
  return { ...run, picked: run.picked.slice(0, -1) };
}

export function completeCurrent(run: AssembleRun): AssembleRun {
  if (!run.current) return run;
  const next: AssembleRun = { ...run, current: null, picked: [], tiles: [], holes: [] };
  if (run.variant === "spell") {
    const hand = [...next.hand, ...next.queue.slice(0, Math.max(0, 3 - next.hand.length))];
    return { ...next, hand, queue: next.queue.slice(Math.max(0, 3 - next.hand.length)) };
  }
  if (next.queue.length === 0) return next;
  return startUnit({ ...next, queue: next.queue.slice(1) }, next.queue[0], run.decoys);
}

export function failCurrent(run: AssembleRun): AssembleRun {
  if (!run.current) return run;
  if (run.current.challenge) {
    return completeCurrent({ ...run, current: null, picked: [], tiles: [], holes: [] });
  }
  const requeue = [...run.queue];
  requeue.splice(Math.min(2, requeue.length), 0, run.current);
  const next: AssembleRun = { ...run, current: null, picked: [], tiles: [], holes: [], queue: requeue };
  if (run.variant === "spell") {
    const draw = Math.max(0, 3 - next.hand.length);
    return { ...next, hand: [...next.hand, ...next.queue.slice(0, draw)], queue: next.queue.slice(draw) };
  }
  if (next.queue.length === 0) return next;
  return startUnit({ ...next, queue: next.queue.slice(1) }, next.queue[0], run.decoys);
}

export function offerChallenge(run: AssembleRun): AssembleRun {
  if (run.variant !== "spell" || run.challengeQueue.length === 0) return run;
  if (run.hand.some((u) => u.challenge) || run.current?.challenge) return run;
  const [next, ...rest] = run.challengeQueue;
  return { ...run, hand: [...run.hand, next], challengeQueue: rest };
}

export function goldFor(unit: AssembleUnit): number {
  return spellGold(normalize(unit.text).length) + (unit.challenge ? 5 : 0);
}

export function hintUntil(run: AssembleRun, ms: number, now: number): AssembleRun {
  return { ...run, hintUntilMs: now + ms };
}

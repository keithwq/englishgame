// FSRS 间隔重复引擎（封装 ts-fsrs 的调度算法）
// 设计：完整 Card 对象序列化存入 UserWordProgress.card (Json)，
// 同时把 due / stability / difficulty / reps / lapses / state 冗余成标量列，
// 便于按到期时间查询与排序。

import { createEmptyCard, fsrs, type Card } from "ts-fsrs";

export type FsrsRating = 1 | 2 | 3 | 4; // Again / Hard / Good / Easy

const scheduler = fsrs();

export function createNewCard(now: Date = new Date()): Card {
  return createEmptyCard(now) as Card;
}

export function reviewCard(card: Card, rating: FsrsRating, now: Date = new Date()) {
  const result = scheduler.next(card, now, rating as 1 | 2 | 3 | 4);
  return { card: result.card as Card, log: result.log };
}

// 从 JSON 反序列化时，Date 字段会变成字符串，需要还原成 Date
export function reviveCard(raw: unknown): Card {
  const c = { ...(raw as Record<string, unknown>) };
  if (typeof c.due === "string") c.due = new Date(c.due);
  if (typeof c.last_review === "string") c.last_review = new Date(c.last_review);
  return c as unknown as Card;
}

// 把 Card 映射成 UserWordProgress 的标量字段（用于查询/展示）
export function cardToScalar(card: Card) {
  return {
    due: card.due,
    stability: card.stability,
    difficulty: card.difficulty,
    scheduledDays: card.scheduled_days,
    reps: card.reps,
    lapses: card.lapses,
    state: Number(card.state),
    lastReview: card.last_review ?? null,
  };
}

export type RatingLabel = "again" | "hard" | "good" | "easy";

export function ratingFromCorrect(correct: boolean, elapsedMs?: number): FsrsRating {
  if (!correct) return 1; // Again
  const ms = elapsedMs ?? 0;
  const fast = ms > 0 && ms < 3000;
  return fast ? 4 : 3;
}

// 可提取性（0-1）：越接近 1 记得越牢
export function retrievability(card: Card, now: Date = new Date()): number {
  return scheduler.retrievability(card, now);
}

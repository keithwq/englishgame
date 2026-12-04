export function enemyHpFor(units: number): number {
  return Math.max(1, units);
}

export function starsFor(heartsLeft: number, heartsMax: number, cleared: boolean): number {
  if (!cleared || heartsLeft <= 0) return 0;
  if (heartsLeft >= heartsMax) return 3;
  if (heartsLeft >= heartsMax - 1) return 2;
  return 1;
}

export function spellTimeSec(length: number, scale = 1): number {
  const base = length >= 9 ? 32 : length >= 6 ? 24 : 18;
  return Math.round(base * scale);
}

export function spellGold(length: number): number {
  return length >= 9 ? 3 : length >= 6 ? 2 : 1;
}

export function isCrit(remainingMs: number, totalMs: number): boolean {
  return totalMs > 0 && remainingMs / totalMs > 0.5;
}

export function battleRewards(correct: number, stars: number, cleared: boolean, bonusGold = 0) {
  const bonus = Math.max(0, bonusGold);
  if (!cleared) return { xp: correct * 3, coins: bonus, petExp: 5 };
  return { xp: correct * 8 + stars * 15, coins: correct * 2 + stars * 5 + bonus, petExp: 15 + stars * 10 };
}
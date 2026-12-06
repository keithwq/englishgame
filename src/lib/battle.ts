// 语灵成长经验规则

export function petExpForLevel(level: number): number {
  return 100 * level;
}

export function applyPetExp(level: number, exp: number, gain: number) {
  let newLevel = level;
  let newExp = exp + gain;
  while (newExp >= petExpForLevel(newLevel)) {
    newExp -= petExpForLevel(newLevel);
    newLevel++;
  }
  return { level: newLevel, exp: newExp, leveledUp: newLevel > level };
}

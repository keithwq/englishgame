import type { EnemyDef } from "../types";

export const DEFAULT_ENEMY: EnemyDef = {
  key: "mistling", name: "迷雾小妖", emoji: "🌫️",
  baseTimeSec: 30, timeScale: 1, decoys: 3, chargeIntervalMs: 12000, hazard: "shuffle",
};

export const ENEMIES: Record<string, EnemyDef> = {
  mistling: DEFAULT_ENEMY,
  confusling: { key: "confusling", name: "混淆兽", emoji: "🌀", baseTimeSec: 30, timeScale: 1, decoys: 5, chargeIntervalMs: 12000, hazard: "hide" },
  hastewasp: { key: "hastewasp", name: "急语蜂", emoji: "🐝", baseTimeSec: 20, timeScale: 0.8, decoys: 3, chargeIntervalMs: 10000, hazard: "shuffle" },
  ironhide: { key: "ironhide", name: "铁甲卫", emoji: "🛡️", baseTimeSec: 35, timeScale: 1.1, decoys: 3, chargeIntervalMs: 14000, hazard: "consume" },
  shadowlord: { key: "shadowlord", name: "遗忘魔王", emoji: "👹", baseTimeSec: 30, timeScale: 1, decoys: 4, chargeIntervalMs: 12000, hazard: "consume" },
};

export function enemyByKey(key: string | null | undefined): EnemyDef {
  return (key && ENEMIES[key]) || DEFAULT_ENEMY;
}
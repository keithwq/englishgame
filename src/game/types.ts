export type EngineKey =
  | "assemble" | "sequence" | "catch" | "match"
  | "steer" | "lane" | "timing" | "defense";

export type MinigameKey =
  | "spell" | "fill" | "anagram" | "dictation"
  | "jigsaw" | "chain" | "river" | "sentenceRain"
  | "whack" | "letterRain" | "bubbles" | "treasure" | "spot" | "flash"
  | "match" | "memory" | "crush" | "domino" | "feed"
  | "snake" | "maze" | "echoMaze"
  | "flight" | "earRun" | "parkour" | "minecart" | "gatekeeper"
  | "wheel" | "fishing" | "breakout"
  | "towerDefense" | "snowball";

export type UnitKind = "word" | "sentence";
export type BattleMode = "battle" | "boss";

export type MinigameDef = {
  key: MinigameKey;
  name: string;
  icon: string;
  engine: EngineKey;
  unit: UnitKind;
  hint: string;
  batch: 1 | 2 | 3 | 4;
};

export type WordEntry = {
  id: string;
  text: string;
  meaning: string;
  phonetic?: string | null;
  example?: string | null;
  exampleMeaning?: string | null;
};

export type SentenceUnit = {
  wordId: string;
  text: string;
  meaning: string;
  tokens: string[];
};

export type EnemyDef = {
  key: string;
  name: string;
  emoji: string;
  baseTimeSec: number;
  timeScale: number;
  decoys: number;
  chargeIntervalMs: number;
  hazard: "hide" | "shuffle" | "consume";
};

import type { EquippedCosmetics } from "./content/cosmetics";

export type PetKit = {
  species?: string;
  cosmetics?: EquippedCosmetics;
  emoji: string;
  name: string;
  level: number;
  extraHearts: number;
  shield: number;
  hint: number;
  slow: number;
};

export type BossGimmick =
  | "erase" | "devour" | "shuffle" | "fold"
  | "thunder" | "armor" | "fade" | "zero";

export type EncounterConfig = {
  sessionId: string;
  stageId: string;
  stageTitle: string;
  chapterTitle: string;
  mode: BattleMode;
  minigame: MinigameKey;
  enemy: EnemyDef;
  pet: PetKit;
  maxHearts: number;
  enemyMaxHp: number;
  words: WordEntry[];
  sentences: SentenceUnit[];
  challengeWords: WordEntry[];
  bossGimmick: BossGimmick | null;
};
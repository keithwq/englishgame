export type BattleSkill = "shield" | "hint" | "slow";

export type BattleState = {
  phase: "playing" | "cleared" | "failed";
  hearts: number;
  maxHearts: number;
  enemyHp: number;
  enemyMaxHp: number;
  combo: number;
  comboMax: number;
  gold: number;
  skills: Record<BattleSkill, number>;
  shieldActive: boolean;
  chargeMs: number;
  chargeIntervalMs: number;
  chargePhase: "idle" | "charging";
  chargingMs: number;
  stunMs: number;
  hazardSeq: number;
};

export const SENTENCE_GOLD = 2;
export const CHALLENGE_EVERY_COMBO = 3;
export const HINT_REVEAL_MS = 1500;
export const SLOW_BONUS_MS = 8000;

const WINDUP_MS = 5000;

export function createBattleState(input: {
  maxHearts: number;
  enemyHp: number;
  shield: number;
  hint: number;
  slow: number;
  chargeIntervalMs: number;
}): BattleState {
  return {
    phase: "playing",
    hearts: input.maxHearts,
    maxHearts: input.maxHearts,
    enemyHp: input.enemyHp,
    enemyMaxHp: input.enemyHp,
    combo: 0,
    comboMax: 0,
    gold: 0,
    skills: { shield: input.shield, hint: input.hint, slow: input.slow },
    shieldActive: false,
    chargeMs: 0,
    chargeIntervalMs: input.chargeIntervalMs,
    chargePhase: "idle",
    chargingMs: 0,
    stunMs: 0,
    hazardSeq: 0,
  };
}

export function castCorrect(state: BattleState, gold: number): BattleState {
  if (state.phase !== "playing") return state;
  const combo = state.combo + 1;
  const fusion = combo % 3 === 0;
  const enemyHp = Math.max(0, state.enemyHp - 1);
  return {
    ...state,
    enemyHp,
    combo,
    comboMax: Math.max(state.comboMax, combo),
    gold: state.gold + Math.max(0, gold) + (fusion ? 2 : 0),
    stunMs: fusion ? state.stunMs + 2000 : state.stunMs,
    chargeMs: 0,
    chargePhase: "idle",
    chargingMs: 0,
    phase: enemyHp === 0 ? "cleared" : "playing",
  };
}

export function castWrong(state: BattleState): BattleState {
  if (state.phase !== "playing") return state;
  if (state.shieldActive) return { ...state, shieldActive: false, combo: 0 };
  const hearts = state.hearts - 1;
  return { ...state, hearts, combo: 0, phase: hearts <= 0 ? "failed" : "playing" };
}

export function useSkill(state: BattleState, skill: BattleSkill): BattleState {
  if (state.phase !== "playing") return state;
  if (state.skills[skill] <= 0) return state;
  if (skill === "shield" && state.shieldActive) return state;
  const skills = { ...state.skills, [skill]: state.skills[skill] - 1 };
  return skill === "shield" ? { ...state, skills, shieldActive: true } : { ...state, skills };
}

export function tick(state: BattleState, dtMs: number): BattleState {
  if (state.phase !== "playing") return state;
  if (state.stunMs > 0) {
    const stunMs = Math.max(0, state.stunMs - dtMs);
    return { ...state, stunMs };
  }
  if (state.chargePhase === "charging") {
    const chargingMs = state.chargingMs + dtMs;
    if (chargingMs >= WINDUP_MS) {
      return { ...state, chargePhase: "idle", chargeMs: 0, chargingMs: 0, hazardSeq: state.hazardSeq + 1 };
    }
    return { ...state, chargingMs };
  }
  const chargeMs = state.chargeMs + dtMs;
  if (chargeMs >= state.chargeIntervalMs) {
    return { ...state, chargeMs: 0, chargePhase: "charging", chargingMs: 0 };
  }
  return { ...state, chargeMs };
}

export function castChallengeSuccess(state: BattleState): BattleState {
  if (state.phase !== "playing") return state;
  const combo = state.combo + 1;
  return {
    ...state,
    combo,
    comboMax: Math.max(state.comboMax, combo),
    gold: state.gold + 5,
    stunMs: state.stunMs + 3000,
    chargeMs: 0,
    chargePhase: "idle",
    chargingMs: 0,
  };
}
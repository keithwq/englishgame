import { setSfxMuted } from "./sfx";
import { normalizeEyeCareLimit, type EyeCareLimitMinutes } from "./eyeCare";

export type AnimLevel = "full" | "reduced";
export type VoiceLanguage = "zh" | "en" | "bilingual";

export type GameSettings = {
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  voiceLang: VoiceLanguage;
  animLevel: AnimLevel;
  hideChineseClue: boolean;
  eyeCareMinutes: EyeCareLimitMinutes;
};

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  sfxEnabled: true,
  voiceEnabled: true,
  voiceLang: "zh",
  animLevel: "full",
  hideChineseClue: false,
  eyeCareMinutes: 0,
};

const STORAGE_KEY = "game.settings.v1";

export function getGameSettings(): GameSettings {
  if (typeof window === "undefined") return { ...DEFAULT_GAME_SETTINGS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GAME_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const voiceLang: VoiceLanguage =
      parsed.voiceLang === "en" || parsed.voiceLang === "bilingual" ? parsed.voiceLang : "zh";
    return {
      sfxEnabled: typeof parsed.sfxEnabled === "boolean" ? parsed.sfxEnabled : true,
      voiceEnabled: typeof parsed.voiceEnabled === "boolean" ? parsed.voiceEnabled : true,
      voiceLang,
      animLevel: parsed.animLevel === "reduced" ? "reduced" : "full",
      hideChineseClue: typeof parsed.hideChineseClue === "boolean" ? parsed.hideChineseClue : false,
      eyeCareMinutes: normalizeEyeCareLimit(parsed.eyeCareMinutes),
    };
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
}

export function shouldShowBattleClue(
  hideChineseClue: boolean,
  peekedCurrentQuestion: boolean,
): boolean {
  return !hideChineseClue || peekedCurrentQuestion;
}

const POS_PREFIX_RE = /^(名词|动词|形容词|副词|介词|连词|代词|短语)\s*[·：:]/;

export function extractCluePosHint(
  cue: string,
  mode: "cast" | "spell" | "rebuttal",
): string {
  if (mode === "rebuttal") {
    return "逻辑反驳 · 读英文证词辨破绽";
  }
  const suffix = mode === "spell" ? "语境拼写" : "语境填空";
  const match = cue.trim().match(POS_PREFIX_RE);
  if (match?.[1]) {
    return `${match[1]} · ${suffix}`;
  }
  return suffix;
}

export function saveGameSettings(partial: Partial<GameSettings>): GameSettings {
  const next: GameSettings = {
    ...getGameSettings(),
    ...partial,
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }
  setSfxMuted(!next.sfxEnabled);
  return next;
}

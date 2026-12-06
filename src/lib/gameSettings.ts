import { setSfxMuted } from "./sfx";

export type AnimLevel = "full" | "reduced";
export type VoiceLanguage = "zh" | "en" | "bilingual";

export type GameSettings = {
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  voiceLang: VoiceLanguage;
  animLevel: AnimLevel;
};

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  sfxEnabled: true,
  voiceEnabled: true,
  voiceLang: "zh",
  animLevel: "full",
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
    };
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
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

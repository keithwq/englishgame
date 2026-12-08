import type { VoiceLanguage } from "@/lib/gameSettings";
import type { SfxName } from "@/lib/sfx";
import type { AgeTier, CampaignStageKind, EnemyTextureKey } from "../campaign";
import type { EquippedCosmetics } from "../content/cosmetics";
import type {
  BeeStoryBeat,
  CameraFocusTarget,
  CutsceneId,
  NagWave,
  RebuttalRound,
  StoryStage,
  WeakWordSeed,
} from "../phaserData";

export type ActiveSceneKey = "world" | "bee" | "nag" | "rebuttal";

export type RebuttalRoundPayload = {
  roundIndex: number;
  total: number;
  round: RebuttalRound;
  hearts: number;
  maxHearts: number;
  shield: number;
  combo: number;
  hintsLeft: number;
  liveCoins: number;
  timePct: number;
  eliminatedWords: string[];
  flawRevealed: boolean;
};

export type RebuttalVerdictPayload = {
  roundIndex: number;
  total: number;
  wonRound: boolean;
  targetWord: string;
  phonetic: string;
  meaning: string;
  counterEn: string;
  counterZh: string;
  verdictZh: string;
};

export type EncounterBeatPayload = {
  beatIndex: number;
  total: number;
  beat: BeeStoryBeat;
  hearts: number;
  maxHearts: number;
  shield: number;
  combo: number;
  hintsLeft: number;
  liveCoins: number;
  chargePct: number;
  remainingMs: number;
  inGrace: boolean;
  gracePct: number;
  resetPicked: boolean;
  eliminatedWords: string[];
  clue: string | null;
  autoFilledIndices: number[];
  noPressureMode?: boolean;
};

export type PhaserToReactEvents = {
  "scene-ready": { scene: ActiveSceneKey };
  "open-wardrobe": undefined;
  "world-pickup": { coins: number; word: string; meaning?: string };
  "encounter-beat": EncounterBeatPayload;
  "encounter-charge": { chargePct: number; remainingMs: number; inGrace: boolean; gracePct: number };
  "beat-inscribed": {
    beatIndex: number;
    total: number;
    en: string;
    zh: string;
    targetWord: string;
    meaning: string;
    phonetic: string;
  };
  "nag-wave": {
    waveIndex: number;
    total: number;
    wave: NagWave;
    patiencePct: number;
    hearts: number;
    maxHearts: number;
    shield?: number;
  };
  "rebuttal-round": RebuttalRoundPayload;
  "rebuttal-timer": { timePct: number };
  "rebuttal-verdict": RebuttalVerdictPayload;
  "battle-result": {
    kind: "bee" | "nag" | "rebuttal";
    stageId: string;
    cleared: boolean;
    stars: number;
    score: number;
    mistakes: number;
    hearts?: number;
    maxHearts?: number;
    wrongCount?: number;
    timeoutCount?: number;
    durationSec?: number;
    hitsCount: number;
    totalBeats: number;
    wrongWords: { word: string; meaning: string; reason?: "wrong" | "timeout" }[];
    wordResults: {
      word: string;
      meaning: string;
      phonetic?: string;
      correct: boolean;
      elapsedMs?: number;
    }[];
  };
  "play-sfx": { name: SfxName };
  "speak-text": { text: string; lang?: string };
  "character-voice": {
    speaker: "fox" | "bee" | "nag";
    mood?: string;
    text?: string;
    enText?: string;
    enPrefix?: string;
  };
  "trigger-cutscene": { id: CutsceneId };
  "open-overworld": undefined;
  "zone-changed": { zoneLabel: string };
  "shard-read-prompt": { shardId: string; word: string; meaning: string };
};

export type ReactToPhaserEvents = {
  "update-cosmetics": { cosmetics: EquippedCosmetics };
  "update-species": { species: string };
  "update-pet-name": { petName: string };
  "launch-orb": { word: string };
  "use-hint": undefined;
  "advance-beat": undefined;
  "set-paused": { paused: boolean };
  "shard-read-result": { shardId: string; success: boolean; starlightEarned?: number };
  "fire-counter": { word: string };
  "submit-rebuttal": { word: string };
  "advance-rebuttal": undefined;
  "start-scene": {
    scene: ActiveSceneKey;
    stageId?: string;
    ageTier?: AgeTier;
    courseCode?: string;
    petName?: string;
    weakWords?: WeakWordSeed[];
    revengeMode?: boolean;
    customBeats?: BeeStoryBeat[];
    trialTitle?: string;
  };
  "set-campaign-state": {
    currentStageKey: string | null;
    currentStageTitle: string;
    currentAnchor: "bee" | "nag" | null;
    clearedCount: number;
    totalCount: number;
    ageTier: AgeTier;
    overworldUnlocked?: boolean;
  };
  "enter-zone": {
    stageKey: string;
    title: string;
    enemyTexture: EnemyTextureKey;
    enemyName: string;
    kind: CampaignStageKind;
    overworldUnlocked: boolean;
  };
  "update-weak-words": { weakWords: WeakWordSeed[] };
  "return-to-map": undefined;
  "focus-camera": { target: CameraFocusTarget };
  "set-story-stage": { stage: StoryStage };
  "walk-to-target": { target: "bee" | "nag" };
  "play-celebration": undefined;
  "cutscene-active": { active: boolean };
  "set-title-mode": { active: boolean };
  "update-settings": { animLevel?: "full" | "reduced"; voiceLang?: VoiceLanguage };
  "set-move-dir": { dx: number; dy: number };
};

type Listener<T> = (payload: T) => void;

class TypedBus<Events extends Record<string, unknown>> {
  private map = new Map<keyof Events, Set<Listener<never>>>();

  on<K extends keyof Events>(event: K, fn: Listener<Events[K]>): () => void {
    let set = this.map.get(event);
    if (!set) {
      set = new Set();
      this.map.set(event, set);
    }
    set.add(fn as Listener<never>);
    return () => {
      set?.delete(fn as Listener<never>);
    };
  }

  emit<K extends keyof Events>(event: K, ...args: Events[K] extends undefined ? [] : [Events[K]]) {
    const set = this.map.get(event);
    if (!set) return;
    const payload = args[0] as Events[K];
    for (const fn of Array.from(set)) {
      (fn as Listener<Events[K]>)(payload);
    }
  }

  clear() {
    this.map.clear();
  }
}

export function applyStartScenePayload(
  registry: { set(key: string, value: unknown): unknown },
  payload: ReactToPhaserEvents["start-scene"],
) {
  if (payload.stageId) registry.set("stageId", payload.stageId);
  if (payload.ageTier) registry.set("ageTier", payload.ageTier);
  if (payload.courseCode) registry.set("courseCode", payload.courseCode);
  if (payload.petName) registry.set("petName", payload.petName);
  if (payload.weakWords) registry.set("weakWords", payload.weakWords);
  registry.set("revengeMode", Boolean(payload.revengeMode));
  registry.set(
    "customBeats",
    payload.customBeats && payload.customBeats.length > 0 ? payload.customBeats : null,
  );
  registry.set("trialTitle", payload.trialTitle ?? null);
}

export class GameBridge {
  toReact = new TypedBus<PhaserToReactEvents>();
  toPhaser = new TypedBus<ReactToPhaserEvents>();

  destroy() {
    this.toReact.clear();
    this.toPhaser.clear();
  }
}

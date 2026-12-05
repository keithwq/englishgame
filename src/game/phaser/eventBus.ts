import type { SfxName } from "@/lib/sfx";
import type { EquippedCosmetics } from "../content/cosmetics";
import type {
  BeeStoryBeat,
  CameraFocusTarget,
  CutsceneId,
  NagWave,
  StoryStage,
} from "../phaserData";

export type ActiveSceneKey = "world" | "bee" | "nag";

export type PhaserToReactEvents = {
  "scene-ready": { scene: ActiveSceneKey };
  "open-wardrobe": undefined;
  "encounter-beat": {
    beatIndex: number;
    total: number;
    beat: BeeStoryBeat;
    hint?: { word: string; phonetic: string; meaning: string } | null;
  };
  "nag-wave": {
    waveIndex: number;
    total: number;
    wave: NagWave;
    patiencePct: number;
    hearts: number;
    maxHearts: number;
  };
  "battle-result": {
    kind: "bee" | "nag";
    cleared: boolean;
    stars: number;
    score: number;
    mistakes: number;
    wrongWords: { word: string; meaning: string }[];
  };
  "play-sfx": { name: SfxName };
  "speak-text": { text: string; lang?: string };
  "character-voice": {
    speaker: "fox" | "bee" | "nag";
    mood?: string;
    text?: string;
    enPrefix?: string;
  };
  "trigger-cutscene": { id: CutsceneId };
};

export type ReactToPhaserEvents = {
  "update-cosmetics": { cosmetics: EquippedCosmetics };
  "launch-orb": { word: string };
  "fire-counter": { word: string };
  "start-scene": { scene: ActiveSceneKey; courseCode?: string; petName?: string };
  "return-to-map": undefined;
  "focus-camera": { target: CameraFocusTarget };
  "set-story-stage": { stage: StoryStage };
  "walk-to-target": { target: "bee" | "nag" };
  "play-celebration": undefined;
  "cutscene-active": { active: boolean };
  "set-title-mode": { active: boolean };
  "update-settings": { animLevel: "full" | "reduced" };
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

export class GameBridge {
  toReact = new TypedBus<PhaserToReactEvents>();
  toPhaser = new TypedBus<ReactToPhaserEvents>();

  destroy() {
    this.toReact.clear();
    this.toPhaser.clear();
  }
}

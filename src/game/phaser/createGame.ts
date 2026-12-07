import type { AnimLevel, VoiceLanguage } from "@/lib/gameSettings";
import * as Phaser from "phaser";
import { AGE_TIER_META, type AgeTier } from "../campaign";
import type { EquippedCosmetics } from "../content/cosmetics";
import type { StoryStage, WeakWordSeed } from "../phaserData";
import type { ActiveSceneKey, GameBridge } from "./eventBus";
import { WorldMapScene } from "./WorldMapScene";
import { BeeEncounterScene } from "./BeeEncounterScene";
import { NagBubbleScene } from "./NagBubbleScene";
import { RebuttalDuelScene } from "./RebuttalDuelScene";

export function createPhaserGame(params: {
  parent: HTMLElement;
  bridge: GameBridge;
  cosmetics: EquippedCosmetics;
  courseCode: string;
  ageTier: AgeTier;
  petName: string;
  petSpecies?: string;
  storyStage: StoryStage;
  startInTitle?: boolean;
  animLevel?: AnimLevel;
  voiceLang?: VoiceLanguage;
  weakWords?: WeakWordSeed[];
  initialScene?: ActiveSceneKey;
  initialStageId?: string;
  currentStageKey?: string | null;
  currentStageTitle?: string;
  currentAnchor?: "bee" | "nag" | null;
  clearedCount?: number;
  totalCount?: number;
  collectedShardWords?: string[];
  revengeMode?: boolean;
}): Phaser.Game {
  const scenes =
    params.initialScene === "nag"
      ? [NagBubbleScene, WorldMapScene, BeeEncounterScene, RebuttalDuelScene]
      : params.initialScene === "rebuttal"
        ? [RebuttalDuelScene, WorldMapScene, BeeEncounterScene, NagBubbleScene]
        : params.initialScene === "bee"
          ? [BeeEncounterScene, WorldMapScene, NagBubbleScene, RebuttalDuelScene]
          : [WorldMapScene, BeeEncounterScene, NagBubbleScene, RebuttalDuelScene];

  const tierMeta = AGE_TIER_META[params.ageTier];

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: params.parent,
    width: params.parent.clientWidth || 420,
    height: params.parent.clientHeight || 760,
    backgroundColor: "#14102d",
    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: false,
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: "arcade",
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: scenes,
  });

  game.registry.set("bridge", params.bridge);
  game.registry.set("cosmetics", params.cosmetics);
  game.registry.set("courseCode", params.courseCode);
  game.registry.set("ageTier", params.ageTier);
  game.registry.set("petName", params.petName);
  game.registry.set("petSpecies", params.petSpecies ?? "fox");
  game.registry.set("storyStage", params.storyStage);
  game.registry.set("titleMode", params.startInTitle ?? true);
  game.registry.set("animLevel", params.animLevel ?? "full");
  game.registry.set("voiceLang", params.voiceLang ?? "zh");
  game.registry.set("weakWords", params.weakWords ?? []);
  game.registry.set(
    "stageId",
    params.initialStageId ??
      (params.initialScene === "nag" ? tierMeta.bossStageKey : tierMeta.firstStageKey),
  );
  game.registry.set("currentStageKey", params.currentStageKey ?? tierMeta.firstStageKey);
  game.registry.set("currentStageTitle", params.currentStageTitle ?? tierMeta.chapterTitle);
  game.registry.set("currentAnchor", params.currentAnchor ?? "bee");
  game.registry.set("clearedCount", params.clearedCount ?? 0);
  game.registry.set("totalCount", params.totalCount ?? 4);
  game.registry.set("collectedShardWords", params.collectedShardWords ?? []);
  game.registry.set("revengeMode", Boolean(params.revengeMode));

  return game;
}

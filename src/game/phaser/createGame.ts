import type { AnimLevel } from "@/lib/gameSettings";
import * as Phaser from "phaser";
import type { EquippedCosmetics } from "../content/cosmetics";
import type { StoryStage } from "../phaserData";
import type { GameBridge } from "./eventBus";
import { WorldMapScene } from "./WorldMapScene";
import { BeeEncounterScene } from "./BeeEncounterScene";
import { NagBubbleScene } from "./NagBubbleScene";

export function createPhaserGame(params: {
  parent: HTMLElement;
  bridge: GameBridge;
  cosmetics: EquippedCosmetics;
  courseCode: string;
  petName: string;
  storyStage: StoryStage;
  startInTitle?: boolean;
  animLevel?: AnimLevel;
}): Phaser.Game {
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
    scene: [WorldMapScene, BeeEncounterScene, NagBubbleScene],
  });

  game.registry.set("bridge", params.bridge);
  game.registry.set("cosmetics", params.cosmetics);
  game.registry.set("courseCode", params.courseCode);
  game.registry.set("petName", params.petName);
  game.registry.set("storyStage", params.storyStage);
  game.registry.set("titleMode", params.startInTitle ?? true);
  game.registry.set("animLevel", params.animLevel ?? "full");

  return game;
}

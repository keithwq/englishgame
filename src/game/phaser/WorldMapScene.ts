import type { AnimLevel } from "@/lib/gameSettings";
import { withBasePath } from "@/lib/basePath";
import * as Phaser from "phaser";
import {
  AGE_TIER_META,
  findCampaignStage,
  getCampaignStagesForTier,
  type AgeTier,
  type CampaignStageKind,
  type EnemyTextureKey,
} from "../campaign";
import type { EquippedCosmetics } from "../content/cosmetics";
import {
  ageTierBackdropKey,
  selectCourtyardShards,
  type CameraFocusTarget,
  type StoryStage,
} from "../phaserData";
import { applyStartScenePayload, type GameBridge } from "./eventBus";
import { createPhaserPet, type PhaserPetHandle } from "./petSprite";
import {
  ensureGameTextures,
  getDpr,
  getGameFontFamily,
  preloadPetAndSpiritTextures,
  spawnComicBubble,
} from "./textures";

type WorldShard = {
  id: string;
  container: Phaser.GameObjects.Container;
  word: string;
  meaning: string;
  x: number;
  collected: boolean;
};

const ZONE_RATIOS = [
  { ratio: 0.16, icon: "⚔️" },
  { ratio: 0.38, icon: "🏛️" },
  { ratio: 0.58, icon: "✨" },
  { ratio: 0.78, icon: "🧭" },
] as const;

export class WorldMapScene extends Phaser.Scene {
  private pet?: PhaserPetHandle;
  private bgTiles: Phaser.GameObjects.Image[] = [];
  private beeGroup?: Phaser.GameObjects.Container;
  private beeImg?: Phaser.GameObjects.Image;
  private beeShadow?: Phaser.GameObjects.Ellipse;
  private beeBadge?: Phaser.GameObjects.Container;
  private beeBadgeBg?: Phaser.GameObjects.Graphics;
  private beeLabel?: Phaser.GameObjects.Text;
  private beePageProp?: Phaser.GameObjects.Container;
  private nagGroup?: Phaser.GameObjects.Container;
  private nagImg?: Phaser.GameObjects.Image;
  private nagBadge?: Phaser.GameObjects.Container;
  private nagBadgeBg?: Phaser.GameObjects.Graphics;
  private nagLabel?: Phaser.GameObjects.Text;
  private portalGroup?: Phaser.GameObjects.Container;
  private guidePill?: Phaser.GameObjects.Container;
  private guidePillBg?: Phaser.GameObjects.Graphics;
  private guideText?: Phaser.GameObjects.Text;
  private signpostItems: { pole: Phaser.GameObjects.Graphics; label: Phaser.GameObjects.Text }[] = [];
  private firefliesEmitter?: Phaser.GameObjects.Particles.ParticleEmitter;
  private shards: WorldShard[] = [];
  private unsubList: (() => void)[] = [];

  private worldW = 2400;
  private groundY = 570;
  private ageTier: AgeTier = "campus";
  private storyStage: StoryStage = "act1_intro";
  private currentStageKey: string | null = "ch1_cp_clocktower";
  private currentStageTitle = "午夜作业钟楼";
  private currentAnchor: "bee" | "nag" | null = "bee";
  private clearedCount = 0;
  private overworldUnlocked = false;
  private lastZoneLabel = "";

  // 当前小地图区域对应的右侧守卫信息（支持从大地图切入任意章节）
  private activeZoneStageKey = "ch1_cp_clocktower";
  private activeZoneKind: CampaignStageKind = "story";
  private activeZoneEnemyName = "拖延时钟蜂";
  private activeZoneEnemyTexture: EnemyTextureKey = "spirit_clock";

  private cutsceneActive = false;
  private shardPromptOpen = false;
  private titleMode = true;
  private animLevel: AnimLevel = "full";
  private attractTime = 0;
  private busyTransition = false;
  private didGreetAct1 = false;

  // 键盘移动控制
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private keyStepCooldownMs = 0;
  private virtualMoveDir = { dx: 0, dy: 0 };

  // 镜头拖拽 / 点击地面寻路状态
  private pointerDownPos: { x: number; y: number } | null = null;
  private startScrollX = 0;
  private isDraggingCamera = false;

  constructor() {
    super("WorldMapScene");
  }

  preload() {
    if (!this.textures.exists("bg_camp")) this.load.image("bg_camp", withBasePath("/game-art/bg-camp-night.png"));
    preloadPetAndSpiritTextures(this);
  }

  create() {
    ensureGameTextures(this);
    this.input.setTopOnly(true);
    this.busyTransition = false;
    this.cutsceneActive = false;
    this.shardPromptOpen = false;
    this.shards = [];
    this.bgTiles = [];
    this.keyStepCooldownMs = 0;
    this.virtualMoveDir = { dx: 0, dy: 0 };

    const bridge = this.registry.get("bridge") as GameBridge;
    const cosmetics = (this.registry.get("cosmetics") as EquippedCosmetics) ?? {};
    const petSpecies = (this.registry.get("petSpecies") as string | undefined) ?? "fox";
    const courseCode = (this.registry.get("courseCode") as string | undefined) ?? "ket";
    this.ageTier = (this.registry.get("ageTier") as AgeTier | undefined) ?? "campus";
    const tierMeta = AGE_TIER_META[this.ageTier];
    const tierStages = getCampaignStagesForTier(this.ageTier);
    const defaultStage = findCampaignStage(
      (this.registry.get("currentStageKey") as string | null | undefined) ?? tierMeta.firstStageKey,
    ) ?? tierStages[0];

    this.storyStage = (this.registry.get("storyStage") as StoryStage) ?? "act1_intro";
    this.currentStageKey =
      (this.registry.get("currentStageKey") as string | null | undefined) ?? tierMeta.firstStageKey;
    this.currentStageTitle =
      (this.registry.get("currentStageTitle") as string | undefined) ?? defaultStage?.title ?? tierMeta.chapterTitle;
    this.currentAnchor = (this.registry.get("currentAnchor") as "bee" | "nag" | null | undefined) ?? "bee";
    this.clearedCount = (this.registry.get("clearedCount") as number | undefined) ?? 0;
    this.overworldUnlocked = this.clearedCount > 0;
    const rightStage =
      (defaultStage && defaultStage.kind !== "boss" ? defaultStage : tierStages.find((s) => s.kind !== "boss")) ??
      tierStages[0];
    this.activeZoneStageKey = rightStage?.key ?? tierMeta.firstStageKey;
    this.activeZoneKind = rightStage?.kind ?? "story";
    this.activeZoneEnemyName = rightStage?.enemyName ?? "守关对手";
    this.activeZoneEnemyTexture = rightStage?.enemyTexture ?? "monster_bee";
    this.titleMode = (this.registry.get("titleMode") as boolean | undefined) ?? true;
    this.animLevel = (this.registry.get("animLevel") as AnimLevel | undefined) ?? "full";
    this.attractTime = 0;
    this.lastZoneLabel = tierMeta.zoneSignposts[1];
    this.signpostItems = [];

    const w = this.scale.width;
    const h = this.scale.height;

    this.worldW = Math.max(Math.round(w * 3.4), 2400);
    this.groundY = h * 0.74;

    this.cameras.main.setBounds(0, 0, this.worldW, h);

    // 图层 0：远景星空飘云视差（scrollFactor 0.35）
    this.buildSkyParallax(w, h);

    // 图层 1：无缝镜像平铺水彩庭院画卷
    this.buildTiledBackdrop(h);

    // 上下柔和渐变暗角
    const topVignette = this.add.graphics();
    topVignette.fillGradientStyle(0x090b1e, 0x090b1e, 0x090b1e, 0x090b1e, 0.34, 0.34, 0, 0);
    topVignette.fillRect(0, 0, w, h * 0.2);
    topVignette.setScrollFactor(0);
    topVignette.setDepth(18);

    const bottomVignette = this.add.graphics();
    bottomVignette.fillGradientStyle(0x090b1e, 0x090b1e, 0x090b1e, 0x090b1e, 0, 0, 0.46, 0.46);
    bottomVignette.fillRect(0, h * 0.86, w, h * 0.14);
    bottomVignette.setScrollFactor(0);
    bottomVignette.setDepth(18);

    // 图层 2：夜雾 + 萤火虫微光
    this.buildAtmosphere(h);

    // 图层 2.5：小地图地标路牌
    this.buildZoneSignposts();

    // 图层 3：石板路地面角色层（扩大漫游尺度）
    const nagX = Math.round(this.worldW * 0.16);
    const foxStartX = Math.round(this.worldW * 0.34);
    const beeX = Math.round(this.worldW * 0.72);

    this.buildOverworldPortal(bridge, 120);
    this.buildBeeNpc(bridge, beeX);
    this.buildNagBossNpc(bridge, nagX);
    this.buildPathShards(bridge, foxStartX, beeX, courseCode);
    this.syncStageVisibility(false);

    // 玩家语灵站立在星光庭院广场
    const pet = createPhaserPet(this, foxStartX, this.groundY, cosmetics, 148, petSpecies);
    pet.container.setDepth(12);
    pet.container.setSize(76, 128);
    pet.container.setInteractive({ useHandCursor: true });
    pet.container.on("pointerdown", () => {
      if (this.titleMode || this.busyTransition || this.cutsceneActive || this.shardPromptOpen || this.isDraggingCamera) return;
      bridge.toReact.emit("play-sfx", { name: "foxHappy" });
      bridge.toReact.emit("character-voice", { speaker: "fox", mood: "greet" });
      pet.playHappyJump();
      const head = pet.getHeadTopWorld();
      spawnComicBubble(this, head.x, head.y - 6, AGE_TIER_META[this.ageTier].entryGreeting, {
        borderColor: 0xfbbf24,
        depth: 35,
      });
    });
    this.pet = pet;

    // 屏幕边缘跨屏导航指示牌
    this.buildOffscreenGuidePill(bridge, w, h);

    // 注册 WASD / 方向键漫游
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasdKeys = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
    }

    // 初始进入模式：标题巡航展示 or 实机小地图探索
    this.applyTitleModeState(this.titleMode);

    // 拖拽漫游地图 + 点击地面寻路
    this.setupWorldPointerNavigation(bridge);

    // 监听 React 指令
    this.unsubList.push(
      bridge.toPhaser.on("update-cosmetics", ({ cosmetics: next }) => {
        this.registry.set("cosmetics", next);
        this.pet?.updateCosmetics(next);
        if (!this.titleMode) this.pet?.playHappyJump();
      }),
      bridge.toPhaser.on("update-species", ({ species }) => {
        this.registry.set("petSpecies", species);
        this.pet?.setSpecies(species);
      }),
      bridge.toPhaser.on("update-pet-name", ({ petName }) => {
        this.registry.set("petName", petName);
      }),
      bridge.toPhaser.on("start-scene", (payload) => {
        applyStartScenePayload(this.registry, payload);
        if (payload.scene === "bee") this.enterBattleScene("BeeEncounterScene");
        if (payload.scene === "nag") this.enterBattleScene("NagBubbleScene");
        if (payload.scene === "rebuttal") this.enterBattleScene("RebuttalDuelScene");
      }),
      bridge.toPhaser.on("set-campaign-state", ({ currentStageKey, currentStageTitle, currentAnchor, clearedCount, totalCount, ageTier, overworldUnlocked }) => {
        const tierChanged = this.ageTier !== ageTier;
        this.ageTier = ageTier;
        this.currentStageKey = currentStageKey;
        this.currentStageTitle = currentStageTitle;
        this.currentAnchor = currentAnchor;
        this.clearedCount = clearedCount;
        this.overworldUnlocked = overworldUnlocked ?? clearedCount > 0;

        const tierStagesNow = getCampaignStagesForTier(ageTier);
        const curStageDef = currentStageKey ? findCampaignStage(currentStageKey) : undefined;
        const rightStageNow =
          (curStageDef && curStageDef.kind !== "boss"
            ? curStageDef
            : tierStagesNow.find((s) => s.kind !== "boss")) ?? tierStagesNow[0];
        if (rightStageNow) {
          this.activeZoneStageKey = rightStageNow.key;
          this.activeZoneKind = rightStageNow.kind;
          this.activeZoneEnemyName = rightStageNow.enemyName;
          this.activeZoneEnemyTexture = rightStageNow.enemyTexture;
        }
        this.refreshSignpostLabels();
        if (tierChanged) {
          this.buildTiledBackdrop(this.scale.height);
        }
        this.registry.set("currentStageKey", currentStageKey);
        this.registry.set("currentStageTitle", currentStageTitle);
        this.registry.set("currentAnchor", currentAnchor);
        this.registry.set("clearedCount", clearedCount);
        this.registry.set("totalCount", totalCount);
        this.registry.set("ageTier", ageTier);
        this.syncStageVisibility(!this.titleMode);
      }),
      bridge.toPhaser.on("enter-zone", ({ stageKey, title, enemyTexture, enemyName, kind, overworldUnlocked }) => {
        this.enterLocalZone(bridge, { stageKey, title, enemyTexture, enemyName, kind, overworldUnlocked });
      }),
      bridge.toPhaser.on("shard-read-result", ({ shardId, success, starlightEarned }) => {
        this.shardPromptOpen = false;
        const shard = this.shards.find((s) => s.id === shardId);
        if (!shard || shard.collected) return;
        if (success) {
          shard.collected = true;
          const prevCollected =
            (this.registry.get("collectedShardWords") as string[] | undefined) ?? [];
          const normalized = shard.word.trim().toLowerCase();
          if (normalized && !prevCollected.includes(normalized)) {
            this.registry.set("collectedShardWords", [...prevCollected, normalized]);
          }
          const sx = shard.container.x;
          const sy = shard.container.y;
          shard.container.destroy();

          const burst = this.add.particles(sx, sy, "fx_glow", {
            speed: { min: 55, max: 145 },
            scale: { start: 0.85, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: 620,
            tint: [0xfde047, 0x38bdf8, 0xa78bfa],
            blendMode: Phaser.BlendModes.ADD,
            emitting: false,
          });
          burst.setDepth(28);
          burst.explode(16);
          this.time.delayedCall(700, () => burst.destroy());

          this.pet?.playHappyJump();
          bridge.toReact.emit("play-sfx", { name: "victory" });
          spawnComicBubble(
            this,
            sx,
            sy - 40,
            `✨ +${starlightEarned ?? 5} 星光 · ${shard.word} (${shard.meaning})`,
            {
              borderColor: 0xfde047,
              duration: 1500,
              depth: 35,
            },
          );
        }
      }),
      bridge.toPhaser.on("update-weak-words", ({ weakWords }) => {
        this.registry.set("weakWords", weakWords);
      }),
      bridge.toPhaser.on("focus-camera", ({ target }) => {
        this.focusCameraOn(target);
      }),
      bridge.toPhaser.on("set-story-stage", ({ stage }) => {
        this.storyStage = stage;
        this.registry.set("storyStage", stage);
        this.syncStageVisibility(!this.titleMode);
      }),
      bridge.toPhaser.on("set-title-mode", ({ active }) => {
        this.titleMode = active;
        this.registry.set("titleMode", active);
        this.applyTitleModeState(active);
      }),
      bridge.toPhaser.on("update-settings", ({ animLevel, voiceLang }) => {
        if (animLevel) {
          this.animLevel = animLevel;
          this.registry.set("animLevel", animLevel);
          if (this.firefliesEmitter) {
            this.firefliesEmitter.emitting = animLevel === "full";
          }
        }
        if (voiceLang) {
          this.registry.set("voiceLang", voiceLang);
        }
      }),
      bridge.toPhaser.on("walk-to-target", ({ target }) => {
        if (target === "bee") this.walkToBeeAndTrigger(bridge);
        if (target === "nag") this.walkToNagAndTrigger(bridge);
      }),
      bridge.toPhaser.on("cutscene-active", ({ active }) => {
        this.cutsceneActive = active;
        if (active) {
          this.virtualMoveDir = { dx: 0, dy: 0 };
        }
        this.syncStageVisibility(false);
        if (!active && !this.titleMode && this.pet) {
          this.cameras.main.startFollow(this.pet.container, true, 0.08, 0.08);
        }
      }),
      bridge.toPhaser.on("set-move-dir", ({ dx, dy }) => {
        this.virtualMoveDir = { dx, dy };
      }),
      bridge.toPhaser.on("play-celebration", () => {
        this.playCelebrationFireworks();
      }),
    );

    if (typeof document !== "undefined" && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!this.scene || !this.sys.isActive()) return;
        this.refreshSignpostLabels();
        this.syncStageVisibility(false);
      });
    }

    const onResize = (gs: Phaser.Structs.Size) => {
      const nw = gs.width;
      const nh = gs.height;
      this.worldW = Math.max(Math.round(nw * 3.4), 2400);
      this.groundY = nh * 0.74;
      this.cameras.main.setBounds(0, 0, this.worldW, nh);
      this.layoutTiledBackdrop(nh);
      if (this.guidePill) {
        this.guidePill.setY(nh * 0.54);
      }
    };
    this.scale.on("resize", onResize);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off("resize", onResize);
      this.unsubList.forEach((fn) => fn());
      this.unsubList = [];
    });

    this.cameras.main.fadeIn(320, 14, 15, 38);
    bridge.toReact.emit("scene-ready", { scene: "world" });
  }

  update(_time: number, delta: number) {
    if (this.titleMode) {
      if (this.animLevel === "full") {
        this.attractTime += delta * 0.00018;
        const maxScroll = Math.max(0, this.worldW - this.scale.width);
        this.cameras.main.scrollX = (Math.sin(this.attractTime) * 0.5 + 0.5) * maxScroll;
      }
      if (this.guidePill) this.guidePill.setVisible(false);
      return;
    }

    const bridge = this.registry.get("bridge") as GameBridge;
    this.handleKeyboardMovement(bridge, delta);
    this.updateZoneIndicator(bridge);
    this.updateGuidePillPosition();
  }

  private activeCampTextureKey(): string {
    const key = ageTierBackdropKey(this.ageTier, "camp");
    return this.textures.exists(key) ? key : "bg_camp";
  }

  private buildTiledBackdrop(h: number) {
    for (const tile of this.bgTiles) tile.destroy();
    this.bgTiles = [];

    const texKey = this.activeCampTextureKey();
    const texFrame = this.textures.get(texKey).get();
    const baseW = Math.max(1, texFrame.width || 960);
    const baseH = Math.max(1, texFrame.height || 540);
    const tileScale = Math.max(h / baseH, 0.5);
    const scaledW = baseW * tileScale;
    const count = Math.max(2, Math.ceil(this.worldW / scaledW) + 1);

    for (let i = 0; i < count; i++) {
      const tile = this.add.image(i * scaledW, 0, texKey).setOrigin(0, 0);
      tile.setScale(tileScale);
      tile.setFlipX(i % 2 === 1);
      tile.setDepth(1);
      this.bgTiles.push(tile);
    }
  }

  private layoutTiledBackdrop(h: number) {
    if (this.bgTiles.length === 0) return;
    const texKey = this.activeCampTextureKey();
    const texFrame = this.textures.get(texKey).get();
    const baseW = Math.max(1, texFrame.width || 960);
    const baseH = Math.max(1, texFrame.height || 540);
    const tileScale = Math.max(h / baseH, 0.5);
    const scaledW = baseW * tileScale;
    for (let i = 0; i < this.bgTiles.length; i++) {
      const tile = this.bgTiles[i];
      tile.setScale(tileScale);
      tile.setPosition(i * scaledW, 0);
    }
  }

  private redrawPillGraphics(
    g: Phaser.GameObjects.Graphics,
    width: number,
    height: number,
    borderColor: number,
    fillColor = 0xfffbf2,
    fillAlpha = 0.96,
  ) {
    g.clear();
    g.fillStyle(fillColor, fillAlpha);
    g.lineStyle(2, borderColor, 1);
    g.fillRoundedRect(-width / 2, -height / 2, width, height, height / 2);
    g.strokeRoundedRect(-width / 2, -height / 2, width, height, height / 2);
  }

  private drawSignpostPole(pole: Phaser.GameObjects.Graphics, label: Phaser.GameObjects.Text) {
    const sw = Math.max(96, Math.ceil(Math.max(label.displayWidth, label.getBounds().width)) + 28);
    pole.clear();
    pole.fillStyle(0x475569, 0.85);
    pole.fillRoundedRect(-3, 0, 6, 48, 3);
    pole.fillStyle(0xfffbf2, 0.94);
    pole.lineStyle(1.5, 0xf0b44c, 0.95);
    pole.fillRoundedRect(-sw / 2, -20, sw, 26, 10);
    pole.strokeRoundedRect(-sw / 2, -20, sw, 26, 10);
  }

  private buildZoneSignposts() {
    const labels = AGE_TIER_META[this.ageTier].zoneSignposts;
    ZONE_RATIOS.forEach((post, idx) => {
      const sx = Math.round(this.worldW * post.ratio);
      const sy = this.groundY - 54;
      const g = this.add.container(sx, sy);
      g.setDepth(6);

      const label = this.add
        .text(0, -7, `${post.icon} ${labels[idx] ?? ""}`, {
          fontFamily: getGameFontFamily(),
          fontSize: "11px",
          fontStyle: "bold",
          color: "#2c221e",
          padding: { left: 8, right: 8, top: 4, bottom: 4 },
          resolution: getDpr(),
        })
        .setOrigin(0.5);

      const pole = this.add.graphics();
      this.drawSignpostPole(pole, label);
      this.signpostItems.push({ pole, label });

      g.add([pole, label]);
    });
  }

  private refreshSignpostLabels() {
    const labels = AGE_TIER_META[this.ageTier].zoneSignposts;
    this.signpostItems.forEach(({ pole, label }, idx) => {
      const post = ZONE_RATIOS[idx];
      if (post && labels[idx]) {
        label.setText(`${post.icon} ${labels[idx]}`);
        this.drawSignpostPole(pole, label);
      }
    });
  }

  private buildOverworldPortal(bridge: GameBridge, portalX: number) {
    const portal = this.add.container(portalX, this.groundY - 22);
    portal.setDepth(13);

    const outer = this.add.circle(0, 0, 38, 0x38bdf8, 0.16);
    outer.setStrokeStyle(2.5, 0xfbbf24, 0.85);
    const inner = this.add.circle(0, 0, 24, 0x4f46e5, 0.42);
    const icon = this.add
      .text(0, -2, "🗺️", {
        fontSize: "24px",
        resolution: getDpr(),
      })
      .setOrigin(0.5);
    const pill = this.createQuestMarker("✦", 0x38bdf8, "世界大地图");
    pill.setPosition(0, -56);

    portal.add([outer, inner, icon, pill]);
    portal.setSize(96, 120);
    portal.setInteractive(new Phaser.Geom.Rectangle(-48, -72, 96, 118), Phaser.Geom.Rectangle.Contains);
    if (portal.input) portal.input.cursor = "pointer";

    this.tweens.add({
      targets: outer,
      scaleX: { from: 0.92, to: 1.1 },
      scaleY: { from: 0.92, to: 1.1 },
      alpha: { from: 0.18, to: 0.36 },
      duration: 1300,
      yoyo: true,
      repeat: -1,
    });

    portal.on("pointerdown", (
      _pointer: Phaser.Input.Pointer,
      _lx: number,
      _ly: number,
      event: Phaser.Types.Input.EventData,
    ) => {
      event.stopPropagation();
      if (this.titleMode || this.busyTransition || this.cutsceneActive || this.shardPromptOpen || !this.overworldUnlocked) {
        return;
      }
      playSfxSafe(bridge, "hint");
      bridge.toReact.emit("open-overworld");
    });

    this.portalGroup = portal;
  }

  private enterLocalZone(
    bridge: GameBridge,
    zone: {
      stageKey: string;
      title: string;
      enemyTexture: EnemyTextureKey;
      enemyName: string;
      kind: CampaignStageKind;
      overworldUnlocked: boolean;
    },
  ) {
    this.activeZoneStageKey = zone.stageKey;
    this.activeZoneKind = zone.kind;
    this.activeZoneEnemyName = zone.enemyName;
    this.activeZoneEnemyTexture = zone.enemyTexture;
    this.currentStageKey = zone.stageKey;
    this.currentStageTitle = zone.title;
    this.currentAnchor = "bee";
    this.overworldUnlocked = zone.overworldUnlocked;

    if (this.beeImg) {
      const texKey = this.textures.exists(zone.enemyTexture) ? zone.enemyTexture : "monster_bee";
      this.beeImg.setTexture(texKey);
      this.beeImg.setScale(116 / Math.max(1, this.beeImg.height));
      this.beeImg.setFlipX(texKey === "monster_bee");
    }
    if (this.beeLabel) {
      this.beeLabel.setText(
        `${zone.kind === "boss" ? "⚔" : zone.kind === "rebuttal" ? "⚖" : "!"} ${zone.title.slice(0, 8)}`,
      );
      if (this.beeBadgeBg) {
        const bw = Math.max(104, Math.ceil(Math.max(this.beeLabel.displayWidth, this.beeLabel.getBounds().width)) + 28);
        this.redrawPillGraphics(this.beeBadgeBg, bw, 30, 0xfbbf24);
      }
    }

    // 轻微染色区分不同探索章节氛围
    const zoneTint =
      zone.kind === "boss"
        ? 0xd8b4fe
        : zone.stageKey === "ch1_ft_firefly"
          ? 0xd9f99d
          : zone.stageKey === "ch1_yt_cipher"
            ? 0xbae6fd
            : 0xffffff;
    for (const tile of this.bgTiles) {
      tile.setTint(zoneTint);
    }

    this.cameras.main.fadeOut(160, 10, 8, 28);
    this.time.delayedCall(170, () => {
      if (this.pet) {
        const entryX = Math.round(this.worldW * 0.34);
        this.pet.stopWalk();
        this.pet.container.setPosition(entryX, this.groundY);
        this.pet.setFacing("right");
        this.cameras.main.centerOn(entryX, this.scale.height / 2);
        this.cameras.main.startFollow(this.pet.container, true, 0.08, 0.08);
      }
      this.syncStageVisibility(false);
      this.cameras.main.fadeIn(220, 10, 8, 28);
      bridge.toReact.emit("zone-changed", { zoneLabel: zone.title });
    });
  }

  private handleKeyboardMovement(bridge: GameBridge, delta: number) {
    if (this.cutsceneActive || this.busyTransition || this.shardPromptOpen || !this.pet) return;
    let dx = this.virtualMoveDir.dx;
    let dy = this.virtualMoveDir.dy;
    if (this.cursors?.left.isDown || this.wasdKeys?.A.isDown) dx -= 1;
    if (this.cursors?.right.isDown || this.wasdKeys?.D.isDown) dx += 1;
    if (this.cursors?.up.isDown || this.wasdKeys?.W.isDown) dy -= 1;
    if (this.cursors?.down.isDown || this.wasdKeys?.S.isDown) dy += 1;

    if (dx === 0 && dy === 0) return;

    this.pet.stopWalk();
    const len = Math.hypot(dx, dy) || 1;
    const speed = 240 * (Math.min(delta, 100) / 1000);
    const nextX = Phaser.Math.Clamp(this.pet.container.x + (dx / len) * speed, 56, this.worldW - 56);
    const minY = this.scale.height * 0.56;
    const maxY = this.scale.height * 0.88;
    const nextY = Phaser.Math.Clamp(this.pet.container.y + (dy / len) * speed, minY, maxY);

    if (dx !== 0) {
      this.pet.setFacing(dx < 0 ? "left" : "right");
    }
    this.pet.container.setPosition(nextX, nextY);
    this.cameras.main.startFollow(this.pet.container, true, 0.08, 0.08);

    this.keyStepCooldownMs -= delta;
    if (this.keyStepCooldownMs <= 0) {
      this.keyStepCooldownMs = 240;
      bridge.toReact.emit("play-sfx", { name: "foxStep" });
    }
  }

  private updateZoneIndicator(bridge: GameBridge) {
    if (!this.pet || this.titleMode) return;
    const ratio = this.pet.container.x / Math.max(1, this.worldW);
    const signs = AGE_TIER_META[this.ageTier].zoneSignposts;
    const zoneLabel =
      ratio < 0.27
        ? signs[0]
        : ratio < 0.48
          ? signs[1]
          : ratio < 0.68
            ? signs[2]
            : signs[3];
    if (zoneLabel !== this.lastZoneLabel) {
      this.lastZoneLabel = zoneLabel;
      bridge.toReact.emit("zone-changed", { zoneLabel });
    }
  }

  private applyTitleModeState(active: boolean) {
    this.beeBadge?.setVisible(!active);
    this.nagBadge?.setVisible(!active);
    this.pet?.container.setVisible(!active);
    this.beeGroup?.setVisible(!active);
    this.portalGroup?.setVisible(!active && this.overworldUnlocked);
    if (active) {
      this.shardPromptOpen = false;
      this.nagGroup?.setVisible(false);
      this.beePageProp?.setVisible(false);
      for (const s of this.shards) s.container.setVisible(false);
      this.cameras.main.stopFollow();
      this.guidePill?.setVisible(false);
      this.attractTime = 0;
      return;
    }

    this.syncStageVisibility(false);
    if (this.pet) {
      const cam = this.cameras.main;
      const w = this.scale.width;
      const h = this.scale.height;
      cam.setDeadzone(w * 0.25, h);
      cam.centerOn(this.pet.container.x, h / 2);
      cam.startFollow(this.pet.container, true, 0.08, 0.08);

      if (this.storyStage === "act1_intro" && !this.didGreetAct1 && this.beeGroup) {
        this.didGreetAct1 = true;
        this.time.delayedCall(350, () => {
          if (!this.scene || this.titleMode || !this.pet) return;
          const head = this.pet.getHeadTopWorld();
          spawnComicBubble(this, head.x, head.y - 6, AGE_TIER_META[this.ageTier].entryGreeting, {
            borderColor: 0x38bdf8,
            duration: 2400,
          });
        });
      }
    }
  }

  private buildSkyParallax(w: number, h: number) {
    const clouds = [
      { x: w * 0.22, y: h * 0.14, scale: 1.1, dur: 22000, drift: 90 },
      { x: w * 0.65, y: h * 0.2, scale: 0.9, dur: 28000, drift: -110 },
      { x: w * 0.95, y: h * 0.12, scale: 1.25, dur: 26000, drift: 85 },
    ];
    for (const c of clouds) {
      const cloud = this.add.image(c.x, c.y, "fx_cloud");
      cloud.setScale(c.scale);
      cloud.setScrollFactor(0.35);
      cloud.setDepth(2);
      cloud.setAlpha(0.7);
      this.tweens.add({
        targets: cloud,
        x: c.x + c.drift,
        duration: c.dur,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
  }

  private buildAtmosphere(h: number) {
    for (let i = 0; i < 6; i++) {
      const mist = this.add.image(this.worldW * (0.1 + i * 0.16), h * 0.68, "fx_mist");
      mist.setScale(1.4, 1.1);
      mist.setScrollFactor(0.88);
      mist.setDepth(3);
      mist.setAlpha(0.36);
      this.tweens.add({
        targets: mist,
        x: mist.x + (i % 2 === 0 ? 50 : -50),
        alpha: { from: 0.24, to: 0.46 },
        duration: 6000 + i * 1100,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    const fireflies = this.add.particles(0, 0, "fx_glow", {
      x: { min: 40, max: this.worldW - 40 },
      y: { min: h * 0.18, max: h * 0.86 },
      speedX: { min: -12, max: 12 },
      speedY: { min: -20, max: -5 },
      scale: { start: 0.36, end: 0 },
      alpha: { start: 0.78, end: 0 },
      lifespan: 2800,
      frequency: 160,
      tint: [0xfef08a, 0xfbbf24, 0x7dd3fc],
      blendMode: Phaser.BlendModes.ADD,
      emitting: this.animLevel === "full",
    });
    fireflies.setDepth(4);
    this.firefliesEmitter = fireflies;
  }

  private buildBeeNpc(bridge: GameBridge, beeX: number) {
    const beeGroup = this.add.container(beeX, this.groundY);
    beeGroup.setDepth(11);

    const groundRing = this.add.ellipse(0, 12, 92, 24, 0xfbbf24, 0.22);
    groundRing.setStrokeStyle(2, 0xfde047, 0.7);
    const beeShadow = this.add.ellipse(0, 12, 68, 16, 0x090d1f, 0.42);
    this.beeShadow = beeShadow;

    const rightTex = this.textures.exists(this.activeZoneEnemyTexture)
      ? this.activeZoneEnemyTexture
      : "monster_bee";
    const beeImg = this.add.image(0, -104, rightTex);
    beeImg.setScale(108 / Math.max(1, beeImg.height));
    beeImg.setFlipX(rightTex === "monster_bee");
    this.beeImg = beeImg;

    // 失窃的发光金色书页（仅启蒙童话线显示）
    const pageProp = this.add.container(-44, -46);
    const pageGlow = this.add.circle(0, 0, 16, 0xfde047, 0.28);
    const pageCard = this.add.graphics();
    pageCard.fillStyle(0xfef3c7, 0.96);
    pageCard.lineStyle(2, 0xf59e0b, 1);
    pageCard.fillRoundedRect(-9, -11, 18, 22, 3);
    pageCard.strokeRoundedRect(-9, -11, 18, 22, 3);
    pageProp.add([pageGlow, pageCard]);
    this.tweens.add({
      targets: pageProp,
      y: "-=8",
      angle: { from: -6, to: 6 },
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    this.beePageProp = pageProp;

    const badge = this.createQuestMarker("!", 0xfbbf24, "__RIGHT_NPC__");
    badge.setPosition(0, -172);
    this.beeBadge = badge;

    beeGroup.add([groundRing, beeShadow, pageProp, beeImg, badge]);
    beeGroup.setSize(128, 220);
    beeGroup.setInteractive(new Phaser.Geom.Rectangle(-64, -185, 128, 210), Phaser.Geom.Rectangle.Contains);
    if (beeGroup.input) beeGroup.input.cursor = "pointer";
    this.beeGroup = beeGroup;

    this.tweens.add({
      targets: beeImg,
      y: "-=12",
      angle: { from: -3, to: 3 },
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    this.tweens.add({
      targets: beeShadow,
      scaleX: { from: 1, to: 0.84 },
      alpha: { from: 0.44, to: 0.26 },
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    this.tweens.add({
      targets: groundRing,
      scaleX: { from: 0.94, to: 1.08 },
      scaleY: { from: 0.94, to: 1.08 },
      alpha: { from: 0.16, to: 0.34 },
      duration: 1200,
      yoyo: true,
      repeat: -1,
    });
    this.tweens.add({
      targets: badge,
      y: "-=6",
      duration: 850,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    beeGroup.on("pointerdown", () => {
      if (this.titleMode || this.busyTransition || this.cutsceneActive || this.shardPromptOpen || this.isDraggingCamera) return;
      this.walkToBeeAndTrigger(bridge);
    });
  }

  private buildPathShards(
    bridge: GameBridge,
    foxStartX: number,
    beeX: number,
    courseCode: string,
  ) {
    const collectedWords =
      (this.registry.get("collectedShardWords") as string[] | undefined) ?? [];
    const shardWords = selectCourtyardShards(courseCode, collectedWords, 6);
    const startX = Math.round(foxStartX + 160);
    const endX = Math.max(startX + 360, beeX - 90);
    const count = shardWords.length;

    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const sx = Math.round(startX + (endX - startX) * t);
      const waveY = (i % 2 === 0 ? -1 : 1) * 18;
      const sy = this.groundY + 10 + waveY;
      const item = shardWords[i] ?? { word: "star", meaning: "星星" };

      const c = this.add.container(sx, sy);
      c.setDepth(16);
      const hitGlow = this.add.circle(0, 0, 26, 0xfde047, 0.14);
      hitGlow.setStrokeStyle(1.5, 0xfde047, 0.36);
      const img = this.add.image(0, 0, "fx_shard");
      const label = this.add
        .text(0, 24, `✨ 词印 · ${item.word}`, {
          fontFamily: getGameFontFamily(),
          fontSize: "11px",
          fontStyle: "bold",
          color: "#fef08a",
          backgroundColor: "rgba(15, 23, 42, 0.78)",
          padding: { left: 6, right: 6, top: 3, bottom: 3 },
          resolution: getDpr(),
        })
        .setOrigin(0.5);

      const hitW = Math.max(
        108,
        Math.ceil(Math.max(label.displayWidth, label.getBounds().width)) + 28,
      );
      const hitH = 92;
      c.add([hitGlow, img, label]);
      c.setSize(hitW, hitH);
      c.setInteractive(
        new Phaser.Geom.Rectangle(-hitW / 2, -40, hitW, hitH),
        Phaser.Geom.Rectangle.Contains,
      );
      if (c.input) c.input.cursor = "pointer";

      this.tweens.add({
        targets: img,
        y: "-=7",
        duration: 950 + i * 110,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });

      const shard: WorldShard = {
        id: `shard_${i}_${item.word}`,
        container: c,
        word: item.word,
        meaning: item.meaning,
        x: sx,
        collected: false,
      };
      this.shards.push(shard);

      c.on("pointerdown", (
        _pointer: Phaser.Input.Pointer,
        _localX: number,
        _localY: number,
        event: Phaser.Types.Input.EventData,
      ) => {
        event.stopPropagation();
        if (
          this.titleMode ||
          this.busyTransition ||
          this.cutsceneActive ||
          this.shardPromptOpen ||
          this.isDraggingCamera ||
          shard.collected ||
          !shard.container.visible ||
          !this.pet
        ) {
          return;
        }
        this.cameras.main.startFollow(this.pet.container, true, 0.08, 0.08);
        this.pet.walkTo(
          sx,
          this.groundY,
          () => this.collectShard(shard, bridge),
          () => bridge.toReact.emit("play-sfx", { name: "foxStep" }),
        );
      });
    }
  }

  private collectShard(shard: WorldShard, bridge: GameBridge) {
    if (shard.collected || !shard.container.visible || this.shardPromptOpen) return;
    this.shardPromptOpen = true;
    this.pet?.stopWalk();
    bridge.toReact.emit("play-sfx", { name: "hint" });
    bridge.toReact.emit("speak-text", { text: shard.word, lang: "en-US" });
    bridge.toReact.emit("shard-read-prompt", {
      shardId: shard.id,
      word: shard.word,
      meaning: shard.meaning,
    });
  }

  private buildNagBossNpc(bridge: GameBridge, nagX: number) {
    const nagGroup = this.add.container(nagX, this.groundY);
    nagGroup.setDepth(11);

    const groundRing = this.add.ellipse(0, 12, 98, 26, 0xf43f5e, 0.24);
    groundRing.setStrokeStyle(2, 0xfb7185, 0.78);
    const nagShadow = this.add.ellipse(0, 12, 78, 18, 0x090d1f, 0.46);

    const bossStageDef = findCampaignStage(AGE_TIER_META[this.ageTier].bossStageKey);
    const bossTex =
      bossStageDef && this.textures.exists(bossStageDef.enemyTexture)
        ? bossStageDef.enemyTexture
        : "monster_nag";
    const nagImg = this.add.image(0, -38, bossTex);
    nagImg.setScale(106 / Math.max(1, nagImg.height));
    this.nagImg = nagImg;

    const badge = this.createQuestMarker("⚔", 0xf43f5e, "__BOSS_NPC__");
    badge.setPosition(0, -106);
    this.nagBadge = badge;

    nagGroup.add([groundRing, nagShadow, nagImg, badge]);
    nagGroup.setSize(128, 150);
    nagGroup.setInteractive(new Phaser.Geom.Rectangle(-64, -120, 128, 145), Phaser.Geom.Rectangle.Contains);
    if (nagGroup.input) nagGroup.input.cursor = "pointer";
    this.nagGroup = nagGroup;

    this.tweens.add({
      targets: nagImg,
      scaleY: { from: nagImg.scaleY, to: nagImg.scaleY * 1.06 },
      y: "-=5",
      duration: 880,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    this.tweens.add({
      targets: badge,
      y: "-=6",
      duration: 920,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    nagGroup.on("pointerdown", () => {
      if (this.titleMode || this.busyTransition || this.cutsceneActive || this.shardPromptOpen || this.isDraggingCamera) return;
      this.walkToNagAndTrigger(bridge);
    });
  }

  private syncStageVisibility(animateSpawn: boolean) {
    const tierMeta = AGE_TIER_META[this.ageTier];
    const bossStageDef = findCampaignStage(tierMeta.bossStageKey);

    if (this.beeImg) {
      const rightTex = this.textures.exists(this.activeZoneEnemyTexture)
        ? this.activeZoneEnemyTexture
        : "monster_bee";
      if (this.beeImg.texture.key !== rightTex) {
        this.beeImg.setTexture(rightTex);
        this.beeImg.setScale(108 / Math.max(1, this.beeImg.height));
        this.beeImg.setFlipX(rightTex === "monster_bee");
      }
    }

    if (this.nagImg && bossStageDef) {
      const bossTex = this.textures.exists(bossStageDef.enemyTexture)
        ? bossStageDef.enemyTexture
        : "monster_nag";
      if (this.nagImg.texture.key !== bossTex) {
        this.nagImg.setTexture(bossTex);
        this.nagImg.setScale(106 / Math.max(1, this.nagImg.height));
      }
    }

    if (this.beeLabel) {
      const prefix =
        this.activeZoneKind === "boss"
          ? "⚔"
          : this.activeZoneKind === "rebuttal"
            ? "⚖"
            : this.clearedCount === 0 || this.currentAnchor === "bee"
              ? "!"
              : "✦";
      const beeTitle = `${prefix} ${this.activeZoneEnemyName.slice(0, 7)}`;
      this.beeLabel.setText(beeTitle);
      if (this.beeBadgeBg) {
        const bw = Math.max(104, Math.ceil(Math.max(this.beeLabel.displayWidth, this.beeLabel.getBounds().width)) + 28);
        this.redrawPillGraphics(this.beeBadgeBg, bw, 30, 0xfbbf24);
      }
    }
    if (this.nagLabel) {
      const nagTitle = `⚔ ${(bossStageDef?.enemyName ?? "终极 BOSS").slice(0, 7)}`;
      this.nagLabel.setText(nagTitle);
      if (this.nagBadgeBg) {
        const nw = Math.max(104, Math.ceil(Math.max(this.nagLabel.displayWidth, this.nagLabel.getBounds().width)) + 28);
        this.redrawPillGraphics(this.nagBadgeBg, nw, 30, 0xfb7185);
      }
    }
    this.beePageProp?.setVisible(!this.titleMode && this.ageTier === "fairytale" && this.storyStage === "act1_intro");
    this.portalGroup?.setVisible(!this.titleMode && this.overworldUnlocked);

    const showShards = !this.titleMode && !this.cutsceneActive;
    for (const s of this.shards) {
      if (!s.collected) s.container.setVisible(showShards);
    }

    if (!this.nagGroup) return;

    const shouldShowNag =
      !this.titleMode && (this.clearedCount >= 1 || this.storyStage !== "act1_intro" || this.currentAnchor === "nag");
    if (shouldShowNag && !this.nagGroup.visible && animateSpawn) {
      this.nagGroup.setVisible(true);
      this.nagGroup.setScale(0.3);
      this.nagGroup.setAlpha(0);
      this.tweens.add({
        targets: this.nagGroup,
        scale: 1,
        alpha: 1,
        duration: 420,
        ease: "Back.easeOut",
      });
    } else {
      this.nagGroup.setVisible(shouldShowNag);
    }
  }

  private buildOffscreenGuidePill(bridge: GameBridge, w: number, h: number) {
    const c = this.add.container(w - 76, h * 0.54);
    c.setScrollFactor(0);
    c.setDepth(30);

    const bg = this.add.graphics();
    this.guidePillBg = bg;

    const txt = this.add
      .text(0, 0, `${this.activeZoneEnemyName.slice(0, 6)} →`, {
        fontFamily: getGameFontFamily(),
        fontSize: "12px",
        fontStyle: "bold",
        color: "#2c221e",
        padding: { left: 8, right: 8, top: 4, bottom: 4 },
        resolution: getDpr(),
      })
      .setOrigin(0.5);
    this.guideText = txt;

    const gw = Math.max(108, Math.ceil(Math.max(txt.displayWidth, txt.getBounds().width)) + 28);
    this.redrawPillGraphics(bg, gw, 34, 0xf0b44c);

    c.add([bg, txt]);
    c.setSize(gw, 34);
    c.setInteractive({ useHandCursor: true });
    c.setVisible(false);
    this.guidePill = c;

    c.on("pointerdown", () => {
      if (this.titleMode || this.busyTransition || this.cutsceneActive || this.shardPromptOpen) return;
      if (this.currentAnchor === "nag") {
        this.walkToNagAndTrigger(bridge);
      } else {
        this.walkToBeeAndTrigger(bridge);
      }
    });
  }

  private updateGuidePillPosition() {
    if (!this.guidePill || !this.guideText) return;
    if (this.titleMode || this.cutsceneActive || this.busyTransition || this.shardPromptOpen || !this.currentAnchor) {
      this.guidePill.setVisible(false);
      return;
    }

    const targetObj = this.currentAnchor === "bee" ? this.beeGroup : this.nagGroup;
    if (!targetObj || !targetObj.visible) {
      this.guidePill.setVisible(false);
      return;
    }

    const cam = this.cameras.main;
    const viewLeft = cam.scrollX + 36;
    const viewRight = cam.scrollX + cam.width - 36;

    if (targetObj.x > viewRight || targetObj.x < viewLeft) {
      const nextLabel =
        targetObj.x > viewRight
          ? this.currentAnchor === "bee"
            ? `${this.activeZoneEnemyName.slice(0, 6)} →`
            : "挑战 BOSS →"
          : this.currentAnchor === "bee"
            ? `← ${this.activeZoneEnemyName.slice(0, 6)}`
            : "← 挑战 BOSS";
      this.guideText.setText(nextLabel);
      const gw = Math.max(108, Math.ceil(Math.max(this.guideText.displayWidth, this.guideText.getBounds().width)) + 28);
      if (this.guidePillBg) {
        this.redrawPillGraphics(this.guidePillBg, gw, 34, 0xf0b44c);
      }
      this.guidePill.setSize(gw, 34);
      this.guidePill.setX(targetObj.x > viewRight ? cam.width - gw / 2 - 12 : gw / 2 + 12);
      this.guidePill.setVisible(true);
    } else {
      this.guidePill.setVisible(false);
    }
  }

  private setupWorldPointerNavigation(bridge: GameBridge) {
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (this.titleMode || this.cutsceneActive || this.busyTransition || this.shardPromptOpen) return;
      this.pointerDownPos = { x: pointer.x, y: pointer.y };
      this.startScrollX = this.cameras.main.scrollX;
      this.isDraggingCamera = false;
    });

    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (
        this.titleMode ||
        !pointer.isDown ||
        !this.pointerDownPos ||
        this.cutsceneActive ||
        this.busyTransition ||
        this.shardPromptOpen
      ) {
        return;
      }
      const dx = pointer.x - this.pointerDownPos.x;
      if (Math.abs(dx) > 10) {
        this.isDraggingCamera = true;
        this.cameras.main.stopFollow();
        const maxScroll = Math.max(0, this.worldW - this.scale.width);
        this.cameras.main.scrollX = Phaser.Math.Clamp(this.startScrollX - dx, 0, maxScroll);
      }
    });

    this.input.on("pointerup", (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      const wasDrag = this.isDraggingCamera;
      this.pointerDownPos = null;
      this.time.delayedCall(20, () => {
        this.isDraggingCamera = false;
      });
      if (this.titleMode || wasDrag || this.cutsceneActive || this.busyTransition || this.shardPromptOpen || !this.pet) return;
      if (currentlyOver && currentlyOver.length > 0) return;

      const worldX = Phaser.Math.Clamp(pointer.worldX, 56, this.worldW - 56);
      const minY = this.scale.height * 0.56;
      const maxY = this.scale.height * 0.88;
      const targetY = Phaser.Math.Clamp(pointer.y, minY, maxY);

      const ring = this.add.ellipse(worldX, targetY + 62, 16, 6, 0xfde047, 0.75);
      ring.setDepth(5);
      this.tweens.add({
        targets: ring,
        scaleX: 3.4,
        scaleY: 2.8,
        alpha: 0,
        duration: 380,
        onComplete: () => ring.destroy(),
      });

      this.cameras.main.startFollow(this.pet.container, true, 0.08, 0.08);
      this.pet.walkTo(worldX, targetY, undefined, () => {
        bridge.toReact.emit("play-sfx", { name: "foxStep" });
      });
    });
  }

  private walkToBeeAndTrigger(bridge: GameBridge) {
    if (this.titleMode || this.busyTransition || this.shardPromptOpen || !this.pet || !this.beeGroup) return;
    this.busyTransition = true;
    const tierMeta = AGE_TIER_META[this.ageTier];
    const targetStageId =
      this.activeZoneStageKey ||
      (this.currentAnchor === "bee" && this.currentStageKey ? this.currentStageKey : tierMeta.firstStageKey);
    const stageDef = findCampaignStage(targetStageId);
    const targetScene: "BeeEncounterScene" | "NagBubbleScene" | "RebuttalDuelScene" =
      stageDef?.kind === "boss"
        ? "NagBubbleScene"
        : stageDef?.kind === "rebuttal"
          ? "RebuttalDuelScene"
          : "BeeEncounterScene";
    this.registry.set("stageId", targetStageId);
    this.cameras.main.startFollow(this.pet.container, true, 0.08, 0.08);
    bridge.toReact.emit("play-sfx", { name: stageDef?.enemySpeaker === "nag" ? "nagLaunch" : "beeBuzz" });

    this.pet.walkTo(
      this.beeGroup.x - 86,
      this.groundY,
      () => {
        this.pet?.setFacing("right");
        this.busyTransition = false;
        if (this.storyStage === "act1_intro" && targetStageId === tierMeta.firstStageKey) {
          bridge.toReact.emit("trigger-cutscene", { id: "bee_pre" });
        } else {
          this.enterBattleScene(targetScene);
        }
      },
      () => bridge.toReact.emit("play-sfx", { name: "foxStep" }),
    );
  }

  private walkToNagAndTrigger(bridge: GameBridge) {
    if (this.titleMode || this.busyTransition || this.shardPromptOpen || !this.pet || !this.nagGroup || !this.nagGroup.visible) return;
    this.busyTransition = true;
    const tierMeta = AGE_TIER_META[this.ageTier];
    const targetStageId =
      this.currentAnchor === "nag" && this.currentStageKey
        ? this.currentStageKey
        : tierMeta.bossStageKey;
    this.registry.set("stageId", targetStageId);
    const stageDef = findCampaignStage(targetStageId);
    const targetScene: "BeeEncounterScene" | "NagBubbleScene" | "RebuttalDuelScene" =
      stageDef?.kind === "rebuttal"
        ? "RebuttalDuelScene"
        : stageDef?.kind === "story"
          ? "BeeEncounterScene"
          : "NagBubbleScene";
    this.cameras.main.startFollow(this.pet.container, true, 0.08, 0.08);
    bridge.toReact.emit("play-sfx", { name: "nagLaunch" });

    this.pet.walkTo(
      this.nagGroup.x + 88,
      this.groundY,
      () => {
        this.pet?.setFacing("left");
        this.busyTransition = false;
        if (targetScene === "BeeEncounterScene" || targetScene === "RebuttalDuelScene") {
          this.enterBattleScene(targetScene);
        } else if (this.storyStage === "act2_ambush" && targetStageId === tierMeta.bossStageKey) {
          bridge.toReact.emit("trigger-cutscene", { id: "nag_pre" });
        } else {
          this.enterBattleScene("NagBubbleScene");
        }
      },
      () => bridge.toReact.emit("play-sfx", { name: "foxStep" }),
    );
  }

  private focusCameraOn(target: CameraFocusTarget) {
    if (this.titleMode) return;
    const cam = this.cameras.main;
    cam.stopFollow();
    const h = this.scale.height;
    let tx = this.pet?.container.x ?? this.worldW * 0.5;
    let ty = h * 0.5;

    if (target === "castle") {
      tx = this.pet?.container.x ?? this.worldW * 0.38;
      ty = h * 0.42;
    } else if (target === "bee" && this.beeGroup) {
      tx = this.beeGroup.x;
      ty = h * 0.52;
      this.tweens.add({ targets: this.beeImg, scaleX: "*=1.1", scaleY: "*=1.1", duration: 150, yoyo: true });
    } else if (target === "nag" && this.nagGroup) {
      tx = this.nagGroup.x;
      ty = h * 0.54;
      this.tweens.add({ targets: this.nagImg, scaleX: "*=1.1", scaleY: "*=1.1", duration: 150, yoyo: true });
    } else if (target === "fox" && this.pet) {
      tx = this.pet.container.x;
      ty = h * 0.54;
      this.pet.playEmoteBounce();
    }

    cam.pan(tx, ty, 520, "Sine.easeInOut", true);
  }

  private enterBattleScene(sceneKey: "BeeEncounterScene" | "NagBubbleScene" | "RebuttalDuelScene") {
    this.busyTransition = true;
    this.virtualMoveDir = { dx: 0, dy: 0 };
    this.cameras.main.zoomTo(1.14, 260);
    this.cameras.main.fadeOut(260, 14, 15, 38);
    this.time.delayedCall(270, () => {
      this.scene.start(sceneKey);
    });
  }

  private playCelebrationFireworks() {
    if (!this.pet || this.animLevel === "reduced") return;
    this.pet.playHappyJump();
    const cx = this.pet.container.x;
    const cy = this.scale.height * 0.36;
    const burst = this.add.particles(cx, cy, "fx_glow", {
      speed: { min: 90, max: 220 },
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: 950,
      tint: [0xfde047, 0xf472b6, 0x38bdf8],
      blendMode: Phaser.BlendModes.ADD,
      emitting: false,
    });
    burst.setDepth(28);
    burst.explode(24);
    this.time.delayedCall(1050, () => burst.destroy());
  }

  private createQuestMarker(symbol: string, color: number, label: string) {
    const c = this.add.container(0, 0);
    const txt = this.add
      .text(0, 0, `${symbol} ${label}`, {
        fontFamily: getGameFontFamily(),
        fontSize: "12px",
        fontStyle: "bold",
        color: "#2c221e",
        padding: { left: 8, right: 8, top: 4, bottom: 4 },
        resolution: getDpr(),
      })
      .setOrigin(0.5);

    const bw = Math.max(104, Math.ceil(Math.max(txt.displayWidth, txt.getBounds().width)) + 28);
    const pill = this.add.graphics();
    this.redrawPillGraphics(pill, bw, 30, color);

    if (label === "__RIGHT_NPC__") {
      this.beeLabel = txt;
      this.beeBadgeBg = pill;
    }
    if (label === "__BOSS_NPC__") {
      this.nagLabel = txt;
      this.nagBadgeBg = pill;
    }

    c.add([pill, txt]);
    return c;
  }
}

function playSfxSafe(bridge: GameBridge, name: "hint" | "pop") {
  bridge.toReact.emit("play-sfx", { name });
}

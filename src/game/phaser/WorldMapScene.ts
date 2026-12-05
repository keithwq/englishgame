import type { AnimLevel } from "@/lib/gameSettings";
import { withBasePath } from "@/lib/basePath";
import * as Phaser from "phaser";
import type { EquippedCosmetics } from "../content/cosmetics";
import type { CameraFocusTarget, StoryStage } from "../phaserData";
import type { GameBridge } from "./eventBus";
import { createPhaserPet, type PhaserPetHandle } from "./petSprite";
import { ensureGameTextures, getDpr, spawnComicBubble } from "./textures";

export class WorldMapScene extends Phaser.Scene {
  private pet?: PhaserPetHandle;
  private bg?: Phaser.GameObjects.Image;
  private beeGroup?: Phaser.GameObjects.Container;
  private beeImg?: Phaser.GameObjects.Image;
  private beeShadow?: Phaser.GameObjects.Ellipse;
  private beeBadge?: Phaser.GameObjects.Container;
  private beeLabel?: Phaser.GameObjects.Text;
  private nagGroup?: Phaser.GameObjects.Container;
  private nagImg?: Phaser.GameObjects.Image;
  private nagBadge?: Phaser.GameObjects.Container;
  private guidePill?: Phaser.GameObjects.Container;
  private guideText?: Phaser.GameObjects.Text;
  private firefliesEmitter?: Phaser.GameObjects.Particles.ParticleEmitter;
  private unsubList: (() => void)[] = [];

  private worldW = 720;
  private groundY = 570;
  private storyStage: StoryStage = "act1_intro";
  private cutsceneActive = false;
  private titleMode = true;
  private animLevel: AnimLevel = "full";
  private attractTime = 0;
  private busyTransition = false;

  // 镜头拖拽 / 点击地面寻路状态
  private pointerDownPos: { x: number; y: number } | null = null;
  private startScrollX = 0;
  private isDraggingCamera = false;

  constructor() {
    super("WorldMapScene");
  }

  preload() {
    if (!this.textures.exists("bg_camp")) this.load.image("bg_camp", withBasePath("/game-art/bg-camp-night.png"));
    if (!this.textures.exists("bg_battle")) this.load.image("bg_battle", withBasePath("/game-art/bg-battle-midnight.png"));
    if (!this.textures.exists("pet_fox")) this.load.image("pet_fox", withBasePath("/game-art/pet-fox.png"));
    if (!this.textures.exists("monster_bee")) this.load.image("monster_bee", withBasePath("/game-art/monster-hastewasp.png"));
    if (!this.textures.exists("monster_nag")) this.load.image("monster_nag", withBasePath("/game-art/monster-confusling.png"));
  }

  create() {
    ensureGameTextures(this);
    this.busyTransition = false;
    this.cutsceneActive = false;

    const bridge = this.registry.get("bridge") as GameBridge;
    const cosmetics = (this.registry.get("cosmetics") as EquippedCosmetics) ?? {};
    this.storyStage = (this.registry.get("storyStage") as StoryStage) ?? "act1_intro";
    this.titleMode = (this.registry.get("titleMode") as boolean | undefined) ?? true;
    this.animLevel = (this.registry.get("animLevel") as AnimLevel | undefined) ?? "full";
    this.attractTime = 0;

    const w = this.scale.width;
    const h = this.scale.height;

    // 1. 清晰构图全景：确保主角居中时两侧 NPC 不会半截卡在屏幕边缘，点击或拖拽后平滑切换全景视角
    const rawW = Math.round(960 * Math.max(h / 540, w / 960));
    this.worldW = Math.max(Math.round(w * 1.75), Math.min(rawW, Math.round(w * 1.95)));
    const bgScale = Math.max(h / 540, this.worldW / 960);
    this.groundY = h * 0.75;

    this.cameras.main.setBounds(0, 0, this.worldW, h);

    // 图层 0：远景星空飘云视差（scrollFactor 0.35）
    this.buildSkyParallax(w, h);

    // 图层 1：水彩庭院主场景
    const bg = this.add.image(0, 0, "bg_camp").setOrigin(0, 0);
    bg.setScale(bgScale);
    bg.setDepth(1);
    this.bg = bg;

    // 上下柔和渐变暗角，无任何生硬几何色块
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

    // 图层 3：石板路地面角色层
    const beeX = this.worldW * 0.84;
    const nagX = this.worldW * 0.14;
    const foxStartX = this.worldW * 0.46;

    this.buildBeeNpc(bridge, beeX);
    this.buildNagBossNpc(bridge, nagX);
    this.syncStageVisibility(false);

    // 玩家小狐狸站立在中央石板广场
    const pet = createPhaserPet(this, foxStartX, this.groundY, cosmetics, 148);
    pet.container.setDepth(12);
    pet.container.setSize(128, 158);
    pet.container.setInteractive({ useHandCursor: true });
    pet.container.on("pointerdown", () => {
      if (this.titleMode || this.busyTransition || this.cutsceneActive || this.isDraggingCamera) return;
      bridge.toReact.emit("play-sfx", { name: "foxHappy" });
      bridge.toReact.emit("character-voice", { speaker: "fox", mood: "dress" });
      pet.playHappyJump();
      const head = pet.getHeadTopWorld();
      spawnComicBubble(this, head.x, head.y - 6, "来挑一套新装扮吧！", {
        borderColor: 0xfbbf24,
        depth: 35,
      });
      bridge.toReact.emit("open-wardrobe");
    });
    this.pet = pet;

    // 屏幕边缘跨屏导航指示牌（标题模式下自动隐藏）
    this.buildOffscreenGuidePill(bridge, w, h);

    // 初始进入模式：标题巡航展示 or 实机跟随狐狸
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
      bridge.toPhaser.on("start-scene", ({ scene, courseCode, petName }) => {
        if (courseCode) this.registry.set("courseCode", courseCode);
        if (petName) this.registry.set("petName", petName);
        if (scene === "bee") this.enterBattleScene("BeeEncounterScene");
        if (scene === "nag") this.enterBattleScene("NagBubbleScene");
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
      bridge.toPhaser.on("update-settings", ({ animLevel }) => {
        this.animLevel = animLevel;
        this.registry.set("animLevel", animLevel);
        if (this.firefliesEmitter) {
          this.firefliesEmitter.emitting = animLevel === "full";
        }
      }),
      bridge.toPhaser.on("walk-to-target", ({ target }) => {
        if (target === "bee") this.walkToBeeAndTrigger(bridge);
        if (target === "nag") this.walkToNagAndTrigger(bridge);
      }),
      bridge.toPhaser.on("cutscene-active", ({ active }) => {
        this.cutsceneActive = active;
        if (!active && !this.titleMode && this.pet) {
          this.cameras.main.startFollow(this.pet.container, true, 0.08, 0.08);
        }
      }),
      bridge.toPhaser.on("play-celebration", () => {
        this.playCelebrationFireworks();
      }),
    );

    const onResize = (gs: Phaser.Structs.Size) => {
      const nw = gs.width;
      const nh = gs.height;
      const nextRawW = Math.round(960 * Math.max(nh / 540, nw / 960));
      this.worldW = Math.max(Math.round(nw * 1.75), Math.min(nextRawW, Math.round(nw * 1.95)));
      const nextScale = Math.max(nh / 540, this.worldW / 960);
      this.groundY = nh * 0.75;
      this.cameras.main.setBounds(0, 0, this.worldW, nh);
      if (this.bg) {
        this.bg.setScale(nextScale);
      }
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
        this.attractTime += delta * 0.00025;
        const maxScroll = Math.max(0, this.worldW - this.scale.width);
        this.cameras.main.scrollX = (Math.sin(this.attractTime) * 0.5 + 0.5) * maxScroll;
      }
      if (this.guidePill) this.guidePill.setVisible(false);
      return;
    }

    this.updateGuidePillPosition();
  }

  private applyTitleModeState(active: boolean) {
    this.beeBadge?.setVisible(!active);
    this.nagBadge?.setVisible(!active);
    this.pet?.container.setVisible(!active);
    this.beeGroup?.setVisible(!active);
    if (active) {
      this.nagGroup?.setVisible(false);
    } else {
      this.syncStageVisibility(false);
    }

    if (active) {
      this.cameras.main.stopFollow();
      this.guidePill?.setVisible(false);
      this.attractTime = 0;
    } else if (this.pet) {
      this.cameras.main.startFollow(this.pet.container, true, 0.08, 0.08);
      this.cameras.main.centerOn(this.pet.container.x, this.scale.height / 2);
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
    for (let i = 0; i < 3; i++) {
      const mist = this.add.image(this.worldW * (0.2 + i * 0.3), h * 0.68, "fx_mist");
      mist.setScale(1.4, 1.1);
      mist.setScrollFactor(0.88);
      mist.setDepth(3);
      mist.setAlpha(0.38);
      this.tweens.add({
        targets: mist,
        x: mist.x + (i % 2 === 0 ? 50 : -50),
        alpha: { from: 0.25, to: 0.48 },
        duration: 6000 + i * 1400,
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
      frequency: 200,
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

    const beeImg = this.add.image(0, -104, "monster_bee");
    beeImg.setScale(108 / Math.max(1, beeImg.height));
    beeImg.setFlipX(true);
    this.beeImg = beeImg;

    const badge = this.createQuestMarker("!", 0xfbbf24, "护蜜小嗡");
    badge.setPosition(0, -172);
    this.beeBadge = badge;

    beeGroup.add([groundRing, beeShadow, beeImg, badge]);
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
      if (this.titleMode || this.busyTransition || this.cutsceneActive || this.isDraggingCamera) return;
      this.walkToBeeAndTrigger(bridge);
    });
  }

  private buildNagBossNpc(bridge: GameBridge, nagX: number) {
    const nagGroup = this.add.container(nagX, this.groundY);
    nagGroup.setDepth(11);

    const groundRing = this.add.ellipse(0, 12, 98, 26, 0xf43f5e, 0.24);
    groundRing.setStrokeStyle(2, 0xfb7185, 0.78);
    const nagShadow = this.add.ellipse(0, 12, 78, 18, 0x090d1f, 0.46);

    const nagImg = this.add.image(0, -38, "monster_nag");
    nagImg.setScale(106 / Math.max(1, nagImg.height));
    this.nagImg = nagImg;

    const badge = this.createQuestMarker("⚔", 0xf43f5e, "絮叨怪·阿糊");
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
      if (this.titleMode || this.busyTransition || this.cutsceneActive || this.isDraggingCamera) return;
      this.walkToNagAndTrigger(bridge);
    });
  }

  private syncStageVisibility(animateSpawn: boolean) {
    if (this.beeLabel) {
      this.beeLabel.setText(this.storyStage === "act1_intro" ? "! 护蜜小嗡" : "♥ 好朋友小嗡");
    }
    if (!this.nagGroup) return;

    const shouldShowNag = !this.titleMode && this.storyStage !== "act1_intro";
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
    bg.fillStyle(0x0f172a, 0.82);
    bg.lineStyle(2, 0xfbbf24, 0.9);
    bg.fillRoundedRect(-64, -17, 128, 34, 17);
    bg.strokeRoundedRect(-64, -17, 128, 34, 17);

    const txt = this.add
      .text(0, 0, "护蜜小嗡 →", {
        fontFamily: "system-ui, -apple-system, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#fde68a",
        resolution: getDpr(),
      })
      .setOrigin(0.5);
    this.guideText = txt;

    c.add([bg, txt]);
    c.setSize(128, 34);
    c.setInteractive({ useHandCursor: true });
    c.setVisible(false);
    this.guidePill = c;

    c.on("pointerdown", () => {
      if (this.titleMode || this.busyTransition || this.cutsceneActive) return;
      if (this.storyStage === "act1_intro") {
        this.walkToBeeAndTrigger(bridge);
      } else if (this.storyStage === "act2_ambush") {
        this.walkToNagAndTrigger(bridge);
      }
    });
  }

  private updateGuidePillPosition() {
    if (!this.guidePill || !this.guideText) return;
    if (this.titleMode || this.cutsceneActive || this.busyTransition || this.storyStage === "chapter1_done") {
      this.guidePill.setVisible(false);
      return;
    }

    const targetObj = this.storyStage === "act1_intro" ? this.beeGroup : this.nagGroup;
    if (!targetObj || !targetObj.visible) {
      this.guidePill.setVisible(false);
      return;
    }

    const cam = this.cameras.main;
    const viewLeft = cam.scrollX + 36;
    const viewRight = cam.scrollX + cam.width - 36;

    if (targetObj.x > viewRight) {
      this.guidePill.setVisible(true);
      this.guidePill.setX(cam.width - 74);
      this.guideText.setText(this.storyStage === "act1_intro" ? "护蜜小嗡 →" : "絮叨怪 →");
    } else if (targetObj.x < viewLeft) {
      this.guidePill.setVisible(true);
      this.guidePill.setX(74);
      this.guideText.setText(this.storyStage === "act1_intro" ? "← 护蜜小嗡" : "← 絮叨怪");
    } else {
      this.guidePill.setVisible(false);
    }
  }

  private setupWorldPointerNavigation(bridge: GameBridge) {
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (this.titleMode || this.cutsceneActive || this.busyTransition) return;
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
        this.busyTransition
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
      if (this.titleMode || wasDrag || this.cutsceneActive || this.busyTransition || !this.pet) return;
      if (currentlyOver && currentlyOver.length > 0) return;

      const worldX = Phaser.Math.Clamp(pointer.worldX, 56, this.worldW - 56);
      const minY = this.scale.height * 0.62;
      const maxY = this.scale.height * 0.84;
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
    if (this.titleMode || this.busyTransition || !this.pet || !this.beeGroup) return;
    this.busyTransition = true;
    this.cameras.main.startFollow(this.pet.container, true, 0.08, 0.08);
    bridge.toReact.emit("play-sfx", { name: "beeBuzz" });

    this.pet.walkTo(
      this.beeGroup.x - 86,
      this.groundY,
      () => {
        this.pet?.setFacing("right");
        this.busyTransition = false;
        if (this.storyStage === "act1_intro") {
          bridge.toReact.emit("trigger-cutscene", { id: "bee_pre" });
        } else {
          this.enterBattleScene("BeeEncounterScene");
        }
      },
      () => bridge.toReact.emit("play-sfx", { name: "foxStep" }),
    );
  }

  private walkToNagAndTrigger(bridge: GameBridge) {
    if (this.titleMode || this.busyTransition || !this.pet || !this.nagGroup || !this.nagGroup.visible) return;
    this.busyTransition = true;
    this.cameras.main.startFollow(this.pet.container, true, 0.08, 0.08);
    bridge.toReact.emit("play-sfx", { name: "nagLaunch" });

    this.pet.walkTo(
      this.nagGroup.x + 88,
      this.groundY,
      () => {
        this.pet?.setFacing("left");
        this.busyTransition = false;
        if (this.storyStage === "act2_ambush") {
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
      tx = this.pet?.container.x ?? this.worldW * 0.46;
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

  private enterBattleScene(sceneKey: "BeeEncounterScene" | "NagBubbleScene") {
    this.busyTransition = true;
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
        fontFamily: "system-ui, -apple-system, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#ffffff",
        resolution: getDpr(),
      })
      .setOrigin(0.5);
    if (label === "护蜜小嗡") {
      this.beeLabel = txt;
    }

    const bw = Math.max(96, Math.ceil(txt.getBounds().width) + 22);
    const pill = this.add.graphics();
    pill.fillStyle(0x0f172a, 0.8);
    pill.lineStyle(2, color, 1);
    pill.fillRoundedRect(-bw / 2, -14, bw, 28, 14);
    pill.strokeRoundedRect(-bw / 2, -14, bw, 28, 14);

    c.add([pill, txt]);
    return c;
  }
}

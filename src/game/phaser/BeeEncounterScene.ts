import * as Phaser from "phaser";
import type { EquippedCosmetics } from "../content/cosmetics";
import { getBeeStoryBeats, type BeeStoryBeat } from "../phaserData";
import type { GameBridge } from "./eventBus";
import { createPhaserPet, type PhaserPetHandle } from "./petSprite";
import { ensureGameTextures, getDpr, spawnComicBubble } from "./textures";

export class BeeEncounterScene extends Phaser.Scene {
  private pet?: PhaserPetHandle;
  private beeImg?: Phaser.GameObjects.Image;
  private beeShadow?: Phaser.GameObjects.Ellipse;
  private beeBubbleBg?: Phaser.GameObjects.Graphics;
  private beeBubbleText?: Phaser.GameObjects.Text;
  private moodBarFill?: Phaser.GameObjects.Graphics;
  private bg?: Phaser.GameObjects.Image;

  private beats: BeeStoryBeat[] = [];
  private beatIdx = 0;
  private mistakes = 0;
  private wrongWords: { word: string; meaning: string }[] = [];
  private locked = false;
  private unsubList: (() => void)[] = [];
  private swayTime = 0;
  private baseCenterX = 0;
  private baseCenterY = 0;
  private animLevel: "full" | "reduced" = "full";

  constructor() {
    super("BeeEncounterScene");
  }

  create() {
    ensureGameTextures(this);
    const bridge = this.registry.get("bridge") as GameBridge;
    const cosmetics = (this.registry.get("cosmetics") as EquippedCosmetics) ?? {};
    const courseCode = (this.registry.get("courseCode") as string) ?? "ket";
    const petName = (this.registry.get("petName") as string) ?? "小语";

    this.beats = getBeeStoryBeats(courseCode, petName);
    this.beatIdx = 0;
    this.mistakes = 0;
    this.wrongWords = [];
    this.locked = false;
    this.swayTime = 0;
    this.animLevel = (this.registry.get("animLevel") as "full" | "reduced" | undefined) ?? "full";

    const w = this.scale.width;
    const h = this.scale.height;
    this.baseCenterX = w / 2;
    this.baseCenterY = h / 2;

    // 1. 略微放大林地舞台以支撑呼吸动态运镜与前景视差
    const bg = this.add.image(w / 2, h / 2, "bg_battle");
    bg.setScale(Math.max(w / Math.max(1, bg.width), h / Math.max(1, bg.height)) * 1.12);
    this.bg = bg;

    // 飘动雾气带
    const mist = this.add.image(w * 0.45, h * 0.48, "fx_mist");
    mist.setScale(1.6, 1.1);
    mist.setAlpha(0.45);
    this.tweens.add({
      targets: mist,
      x: w * 0.62,
      alpha: { from: 0.3, to: 0.55 },
      duration: 4600,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    // 底部操作甲板自然压暗过渡
    const bottomGrad = this.add.graphics();
    bottomGrad.fillGradientStyle(0x0f172a, 0x0f172a, 0x0b0f26, 0x0b0f26, 0, 0, 0.85, 0.85);
    bottomGrad.fillRect(0, h * 0.54, w, h * 0.46);

    // 萤火氛围
    this.add.particles(0, 0, "fx_glow", {
      x: { min: 0, max: w },
      y: { min: h * 0.08, max: h * 0.62 },
      speedY: { min: -20, max: -6 },
      scale: { start: 0.35, end: 0 },
      alpha: { start: 0.78, end: 0 },
      lifespan: 2400,
      frequency: 240,
      tint: [0xfef08a, 0x7dd3fc],
      blendMode: Phaser.BlendModes.ADD,
    });

    // 2. 左侧小狐狸稳稳站在林地地面
    const floorY = h * 0.49;
    const pet = createPhaserPet(this, w * 0.24, floorY, cosmetics, 146);
    this.pet = pet;

    // 3. 右侧护蜜小嗡悬空飞舞，但地面投影严丝合缝留在草地地板 y = floorY + 26
    const beeX = w * 0.74;
    const beeY = h * 0.34;
    const beeShadow = this.add.ellipse(beeX, floorY + 24, 82, 16, 0x090d1f, 0.44);
    this.beeShadow = beeShadow;

    const beeImg = this.add.image(beeX, beeY, "monster_bee");
    beeImg.setScale(128 / Math.max(1, beeImg.height));
    beeImg.setFlipX(true);
    this.beeImg = beeImg;

    this.tweens.add({
      targets: beeImg,
      y: "-=10",
      duration: 980,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    this.tweens.add({
      targets: beeShadow,
      scaleX: { from: 1, to: 0.82 },
      alpha: { from: 0.44, to: 0.28 },
      duration: 980,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    // 开心安抚进度条
    const barBg = this.add.graphics();
    barBg.fillStyle(0x0f172a, 0.75);
    barBg.fillRoundedRect(beeX - 54, beeY - 82, 108, 12, 6);
    this.moodBarFill = this.add.graphics();
    this.redrawMoodBar(0);

    // 小蜜蜂高分屏漫画气泡
    this.beeBubbleBg = this.add.graphics();
    this.beeBubbleText = this.add
      .text(beeX - 18, beeY - 114, "", {
        fontFamily: "system-ui, -apple-system, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#1e293b",
        align: "center",
        wordWrap: { width: 156 },
        resolution: getDpr(),
      })
      .setOrigin(0.5);

    this.emitCurrentBeat(bridge, null);
    bridge.toReact.emit("play-sfx", { name: "beeBuzz" });

    // 4. 监听 React 发来的魔法法球发射与返回指令
    this.unsubList.push(
      bridge.toPhaser.on("launch-orb", ({ word }) => {
        this.handleOrbLaunch(bridge, word);
      }),
      bridge.toPhaser.on("return-to-map", () => {
        this.scene.start("WorldMapScene");
      }),
      bridge.toPhaser.on("update-cosmetics", ({ cosmetics: next }) => {
        this.registry.set("cosmetics", next);
        this.pet?.updateCosmetics(next);
      }),
      bridge.toPhaser.on("update-settings", ({ animLevel }) => {
        this.animLevel = animLevel;
        this.registry.set("animLevel", animLevel);
      }),
    );

    const onResize = (gs: Phaser.Structs.Size) => {
      this.baseCenterX = gs.width / 2;
      this.baseCenterY = gs.height / 2;
      if (this.bg) {
        this.bg.setPosition(gs.width / 2, gs.height / 2);
        this.bg.setScale(Math.max(gs.width / Math.max(1, this.bg.width), gs.height / Math.max(1, this.bg.height)) * 1.12);
      }
    };
    this.scale.on("resize", onResize);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off("resize", onResize);
      this.unsubList.forEach((fn) => fn());
      this.unsubList = [];
    });

    this.cameras.main.fadeIn(260, 14, 15, 38);
    bridge.toReact.emit("scene-ready", { scene: "bee" });
  }

  update(_time: number, delta: number) {
    if (this.animLevel === "reduced") return;
    // 轻微林地呼吸运镜，让背景活起来
    this.swayTime += delta * 0.0012;
    if (this.bg) {
      this.bg.x = this.baseCenterX + Math.sin(this.swayTime) * 10;
      this.bg.y = this.baseCenterY + Math.cos(this.swayTime * 0.8) * 5;
    }
  }

  private redrawMoodBar(pct: number) {
    if (!this.moodBarFill || !this.beeImg) return;
    const x = this.beeImg.x - 52;
    const y = this.beeImg.y - 80;
    this.moodBarFill.clear();
    this.moodBarFill.fillStyle(0x34d399, 1);
    this.moodBarFill.fillRoundedRect(x, y, Math.max(8, 104 * pct), 8, 4);
  }

  private setBeeBubble(text: string) {
    if (!this.beeBubbleBg || !this.beeBubbleText || !this.beeImg) return;
    this.beeBubbleText.setText(text);
    const bounds = this.beeBubbleText.getBounds();
    const padX = 12;
    const padY = 8;
    const bw = Math.max(96, Math.ceil(bounds.width) + padX * 2);
    const bh = Math.max(30, Math.ceil(bounds.height) + padY * 2);
    const bx = this.beeBubbleText.x - bw / 2;
    const by = this.beeBubbleText.y - bh / 2;

    this.beeBubbleBg.clear();
    this.beeBubbleBg.fillStyle(0xffffff, 0.96);
    this.beeBubbleBg.lineStyle(2, 0xfbbf24, 1);
    this.beeBubbleBg.fillRoundedRect(bx, by, bw, bh, 12);
    this.beeBubbleBg.strokeRoundedRect(bx, by, bw, bh, 12);
  }

  private emitCurrentBeat(
    bridge: GameBridge,
    hint: { word: string; phonetic: string; meaning: string } | null,
  ) {
    const beat = this.beats[this.beatIdx];
    if (!beat) return;
    this.setBeeBubble(beat.beeBubble);
    this.redrawMoodBar(this.beatIdx / Math.max(1, this.beats.length));
    bridge.toReact.emit("encounter-beat", {
      beatIndex: this.beatIdx,
      total: this.beats.length,
      beat,
      hint,
    });
  }

  private handleOrbLaunch(bridge: GameBridge, pickedWord: string) {
    if (this.locked || !this.pet || !this.beeImg) return;
    const beat = this.beats[this.beatIdx];
    if (!beat) return;

    this.locked = true;
    const start = this.pet.getWandTipWorld();
    const headTop = this.pet.getHeadTopWorld();
    const targetX = this.beeImg.x;
    const targetY = this.beeImg.y;
    const boltColor = this.pet.getBoltColor();
    const isCorrect = pickedWord.toLowerCase() === beat.targetWord.toLowerCase();

    // 狐狸发招：独有音色 + 战斗口号气泡
    this.pet.playCastAnim();
    bridge.toReact.emit("play-sfx", { name: "foxCast" });
    const castLine = this.beatIdx % 2 === 0 ? "看我的星光魔法！" : "咻——接招吧！";
    spawnComicBubble(this, headTop.x + 8, headTop.y - 4, castLine, {
      borderColor: 0xfde047,
      duration: 950,
    });
    if (isCorrect) {
      bridge.toReact.emit("character-voice", { speaker: "fox", text: castLine });
    }

    // 抛物线发光法球 + 粒子尾迹
    const orb = this.add.circle(start.x, start.y, 11, boltColor);
    const trail = this.add.particles(0, 0, "fx_glow", {
      follow: orb,
      scale: { start: 0.65, end: 0 },
      alpha: { start: 0.9, end: 0 },
      lifespan: 340,
      frequency: 18,
      tint: boltColor,
      blendMode: Phaser.BlendModes.ADD,
    });

    const endX = isCorrect ? targetX : targetX - 30;
    const endY = isCorrect ? targetY : targetY - 85;
    const ctrlX = (start.x + endX) / 2;
    const ctrlY = Math.min(start.y, endY) - 80;
    const curve = new Phaser.Curves.QuadraticBezier(
      new Phaser.Math.Vector2(start.x, start.y),
      new Phaser.Math.Vector2(ctrlX, ctrlY),
      new Phaser.Math.Vector2(endX, endY),
    );

    const progress = { t: 0 };
    this.tweens.add({
      targets: progress,
      t: 1,
      duration: 420,
      ease: "Quad.easeOut",
      onUpdate: () => {
        const pt = curve.getPoint(progress.t);
        orb.setPosition(pt.x, pt.y);
      },
      onComplete: () => {
        trail.stop();
        orb.destroy();
        this.time.delayedCall(400, () => trail.destroy());

        if (!isCorrect) {
          this.mistakes += 1;
          if (!this.wrongWords.some((w) => w.word === beat.targetWord)) {
            this.wrongWords.push({ word: beat.targetWord, meaning: beat.meaning });
          }
          bridge.toReact.emit("play-sfx", { name: "beeAnnoyed" });
          bridge.toReact.emit("character-voice", {
            speaker: "bee",
            mood: "miss",
            enPrefix: beat.targetWord,
          });
          spawnComicBubble(this, targetX - 24, targetY - 62, "嗡哼！不是这个词！", {
            borderColor: 0xf43f5e,
            textColor: "#881337",
            duration: 1150,
          });
          if (this.beeImg) {
            this.tweens.add({
              targets: this.beeImg,
              x: "+=10",
              duration: 70,
              yoyo: true,
              repeat: 2,
            });
          }
          this.locked = false;
          this.emitCurrentBeat(bridge, {
            word: beat.targetWord,
            phonetic: beat.phonetic,
            meaning: beat.meaning,
          });
          return;
        }

        // 命中正中：小嗡专属受击音 + 蜜蜂可爱反应气泡 + 英文整句后接蜜蜂回应语音
        bridge.toReact.emit("play-sfx", { name: "beeHit" });
        bridge.toReact.emit("play-sfx", { name: "coin" });
        bridge.toReact.emit("character-voice", {
          speaker: "bee",
          mood: "hit",
          enPrefix: beat.en,
        });
        spawnComicBubble(this, targetX - 18, targetY - 60, "嗡呀！好香的星光！", {
          borderColor: 0x34d399,
          textColor: "#065f46",
          duration: 1200,
        });
        this.cameras.main.shake(110, 0.006);

        const burst = this.add.particles(targetX, targetY, "fx_heart", {
          speed: { min: 45, max: 130 },
          scale: { start: 0.7, end: 0 },
          alpha: { start: 1, end: 0 },
          lifespan: 700,
          emitting: false,
        });
        burst.explode(10);
        this.time.delayedCall(800, () => burst.destroy());

        const coins = this.add.particles(targetX, targetY, "fx_coin", {
          speed: { min: 70, max: 160 },
          angle: { min: 220, max: 320 },
          gravityY: 260,
          scale: { start: 0.6, end: 0.25 },
          alpha: { start: 1, end: 0 },
          lifespan: 800,
          emitting: false,
        });
        coins.explode(6);
        this.time.delayedCall(900, () => coins.destroy());

        if (this.beeImg) {
          this.tweens.add({
            targets: this.beeImg,
            angle: { from: -12, to: 12 },
            scaleX: this.beeImg.scaleX * 1.12,
            scaleY: this.beeImg.scaleY * 1.12,
            duration: 140,
            yoyo: true,
          });
        }

        if (this.pet && this.beatIdx < this.beats.length - 1) {
          this.tweens.add({
            targets: this.pet.container,
            x: "+=14",
            duration: 300,
            ease: "Quad.easeOut",
          });
        }

        this.beatIdx += 1;
        this.redrawMoodBar(this.beatIdx / Math.max(1, this.beats.length));

        this.time.delayedCall(850, () => {
          if (this.beatIdx >= this.beats.length) {
            bridge.toReact.emit("play-sfx", { name: "beeHappy" });
            bridge.toReact.emit("play-sfx", { name: "victory" });
            this.cameras.main.zoomTo(1.06, 420);
            this.pet?.playHappyJump();
            if (this.pet) {
              const ht = this.pet.getHeadTopWorld();
              spawnComicBubble(this, ht.x, ht.y, "太好啦，我们和好啦！", {
                borderColor: 0xfde047,
              });
            }
            const stars = this.mistakes === 0 ? 3 : this.mistakes <= 2 ? 2 : 1;
            const score = Math.max(70, 100 - this.mistakes * 8);
            bridge.toReact.emit("battle-result", {
              kind: "bee",
              cleared: true,
              stars,
              score,
              mistakes: this.mistakes,
              wrongWords: this.wrongWords,
            });
          } else {
            this.locked = false;
            this.emitCurrentBeat(bridge, null);
          }
        });
      },
    });
  }
}

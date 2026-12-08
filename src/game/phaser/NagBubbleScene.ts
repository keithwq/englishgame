import type { VoiceLanguage } from "@/lib/gameSettings";
import * as Phaser from "phaser";
import {
  AGE_TIER_META,
  buildBossStageWaves,
  CAMPAIGN_STAGES,
  findCampaignStage,
  type AgeTier,
  type EnemyReactionLine,
} from "../campaign";
import type { EquippedCosmetics } from "../content/cosmetics";
import {
  ageTierBackdropKey,
  getPetHurtBubble,
  getPetPassive,
  type NagWave,
  type WeakWordSeed,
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

type ActiveBubble = {
  container: Phaser.GameObjects.Container;
  wave: NagWave;
  baseY: number;
  elapsed: number;
  destroyed: boolean;
};

export class NagBubbleScene extends Phaser.Scene {
  private pet?: PhaserPetHandle;
  private bossImg?: Phaser.GameObjects.Image;
  private bossShadow?: Phaser.GameObjects.Ellipse;
  private bottomGrad?: Phaser.GameObjects.Graphics;
  private bg?: Phaser.GameObjects.Image;
  private petZone?: Phaser.GameObjects.Zone;

  private waves: NagWave[] = [];
  private stageId = "ch1_nag_bridge";
  private waveIdx = 0;
  private hearts = 3;
  private readonly maxHearts = 3;
  private shield = 0;
  private chargeSpeedMult = 1;
  private hits = 0;
  private wrongWords: { word: string; meaning: string }[] = [];
  private wordResults: {
    word: string;
    meaning: string;
    phonetic?: string;
    correct: boolean;
    elapsedMs?: number;
  }[] = [];
  private battleStartedAt = 0;
  private waveStartedAt = 0;
  private wrongCount = 0;
  private timeoutCount = 0;
  private waveHadMistake = false;
  private activeBubble: ActiveBubble | null = null;
  private finished = false;
  private paused = false;
  private unsubList: (() => void)[] = [];
  private swayTime = 0;
  private baseCenterX = 0;
  private baseCenterY = 0;
  private animLevel: "full" | "reduced" = "full";
  private voiceLang: VoiceLanguage = "zh";
  private ageTier: AgeTier = "campus";
  private enemyHitLines: EnemyReactionLine[] = [];
  private enemyVictoryLine: EnemyReactionLine = {
    zh: "呜呜，书页还你，我先撤啦！",
    en: "Fine, take the page back, I'm out!",
  };

  constructor() {
    super("NagBubbleScene");
  }

  preload() {
    preloadPetAndSpiritTextures(this);
  }

  create() {
    ensureGameTextures(this);
    const bridge = this.registry.get("bridge") as GameBridge;
    const cosmetics = (this.registry.get("cosmetics") as EquippedCosmetics) ?? {};
    const courseCode = (this.registry.get("courseCode") as string) ?? "ket";
    const ageTier = (this.registry.get("ageTier") as AgeTier | undefined) ?? "campus";
    this.ageTier = ageTier;
    const fallbackBossKey = AGE_TIER_META[ageTier].bossStageKey;
    const stageId = (this.registry.get("stageId") as string | undefined) ?? fallbackBossKey;
    const petSpecies = (this.registry.get("petSpecies") as string) ?? "fox";
    const weakWords = (this.registry.get("weakWords") as WeakWordSeed[] | undefined) ?? [];

    const resolvedStage =
      findCampaignStage(stageId) ?? findCampaignStage(fallbackBossKey) ?? CAMPAIGN_STAGES[2];
    const passive = getPetPassive(petSpecies);
    const revengeMode = Boolean(this.registry.get("revengeMode"));
    this.stageId = stageId;
    this.enemyHitLines = resolvedStage.enemyHitLines;
    this.enemyVictoryLine = resolvedStage.enemyVictoryLine;
    this.waves = buildBossStageWaves(stageId, courseCode, ageTier, weakWords, {
      maxWeakWaves: revengeMode ? 6 : 3,
    });
    this.waveIdx = 0;
    this.hearts = this.maxHearts;
    this.shield = passive.startShield;
    this.chargeSpeedMult = passive.chargeSpeedMult;
    this.hits = 0;
    this.wrongWords = [];
    this.wordResults = [];
    this.battleStartedAt = this.time.now;
    this.waveStartedAt = 0;
    this.wrongCount = 0;
    this.timeoutCount = 0;
    this.waveHadMistake = false;
    this.activeBubble = null;
    this.finished = false;
    this.paused = false;
    this.physics.world.isPaused = false;
    this.swayTime = 0;
    this.animLevel = (this.registry.get("animLevel") as "full" | "reduced" | undefined) ?? "full";
    this.voiceLang = (this.registry.get("voiceLang") as VoiceLanguage | undefined) ?? "zh";

    const w = this.scale.width;
    const h = this.scale.height;
    this.baseCenterX = w / 2;
    this.baseCenterY = h / 2;

    const bgKey = ageTierBackdropKey(ageTier, "battle");
    const bg = this.add.image(w / 2, h / 2, this.textures.exists(bgKey) ? bgKey : "bg_battle");
    bg.setScale(Math.max(w / Math.max(1, bg.width), h / Math.max(1, bg.height)) * 1.12);
    this.bg = bg;

    // 流动夜雾 + 萤火粒子
    const mist = this.add.image(w * 0.5, h * 0.48, "fx_mist");
    mist.setScale(1.6, 1.1);
    mist.setAlpha(0.42);
    this.tweens.add({
      targets: mist,
      x: w * 0.35,
      duration: 4200,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    this.add.particles(0, 0, "fx_glow", {
      x: { min: 0, max: w },
      y: { min: h * 0.1, max: h * 0.6 },
      speedY: { min: -16, max: -5 },
      scale: { start: 0.35, end: 0 },
      alpha: { start: 0.72, end: 0 },
      lifespan: 2200,
      frequency: 260,
      tint: [0xfda4af, 0x7dd3fc],
      blendMode: Phaser.BlendModes.ADD,
    });

    const bottomGrad = this.add.graphics();
    bottomGrad.fillGradientStyle(0x0f172a, 0x0f172a, 0x0b0f26, 0x0b0f26, 0, 0, 0.88, 0.88);
    bottomGrad.fillRect(0, h * 0.54, w, h * 0.46);
    this.bottomGrad = bottomGrad;

    // 左侧语灵稳稳站在地面上 + 物理受击区域
    const petX = w * 0.2;
    const petY = h * 0.47;
    const pet = createPhaserPet(this, petX, petY, cosmetics, 138, petSpecies);
    this.pet = pet;

    const petZone = this.add.zone(petX + 18, petY, 54, 120);
    this.physics.add.existing(petZone, true);
    this.petZone = petZone;

    // 右侧捣乱谜语怪稳立于同一地面平面
    const bossX = w * 0.81;
    const bossY = h * 0.44;
    const bossShadow = this.add.ellipse(bossX, bossY + 52, 86, 18, 0x090d1f, 0.46);
    this.bossShadow = bossShadow;
    const bossTex = this.textures.exists(resolvedStage.enemyTexture)
      ? resolvedStage.enemyTexture
      : "monster_nag";
    const bossImg = this.add.image(bossX, bossY, bossTex);
    bossImg.setScale(122 / Math.max(1, bossImg.height));
    this.bossImg = bossImg;

    this.tweens.add({
      targets: bossImg,
      y: "-=6",
      scaleY: { from: bossImg.scaleY, to: bossImg.scaleY * 1.05 },
      duration: 850,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    this.spawnNextWave(bridge);

    this.unsubList.push(
      bridge.toPhaser.on("fire-counter", ({ word }) => {
        if (this.paused) return;
        this.fireCounterBolt(bridge, word);
      }),
      bridge.toPhaser.on("set-paused", ({ paused }) => {
        this.paused = paused;
        this.physics.world.isPaused = paused;
      }),
      bridge.toPhaser.on("start-scene", (payload) => {
        applyStartScenePayload(this.registry, payload);
        if (payload.scene === "nag") this.scene.restart();
        if (payload.scene === "bee") this.scene.start("BeeEncounterScene");
        if (payload.scene === "rebuttal") this.scene.start("RebuttalDuelScene");
        if (payload.scene === "world") this.scene.start("WorldMapScene");
      }),
      bridge.toPhaser.on("update-weak-words", ({ weakWords: nextWeak }) => {
        this.registry.set("weakWords", nextWeak);
      }),
      bridge.toPhaser.on("return-to-map", () => {
        this.scene.start("WorldMapScene");
      }),
      bridge.toPhaser.on("update-cosmetics", ({ cosmetics: next }) => {
        this.registry.set("cosmetics", next);
        this.pet?.updateCosmetics(next);
      }),
      bridge.toPhaser.on("update-pet-name", ({ petName }) => {
        this.registry.set("petName", petName);
      }),
      bridge.toPhaser.on("update-settings", ({ animLevel, voiceLang }) => {
        if (animLevel) {
          this.animLevel = animLevel;
          this.registry.set("animLevel", animLevel);
        }
        if (voiceLang) {
          this.voiceLang = voiceLang;
          this.registry.set("voiceLang", voiceLang);
        }
      }),
    );

    const onResize = (gs: Phaser.Structs.Size) => {
      const rw = gs.width;
      const rh = gs.height;
      this.baseCenterX = rw / 2;
      this.baseCenterY = rh / 2;
      if (this.bg) {
        this.bg.setPosition(rw / 2, rh / 2);
        this.bg.setScale(Math.max(rw / Math.max(1, this.bg.width), rh / Math.max(1, this.bg.height)) * 1.12);
      }
      if (this.bottomGrad) {
        this.bottomGrad.clear();
        this.bottomGrad.fillGradientStyle(0x0f172a, 0x0f172a, 0x0b0f26, 0x0b0f26, 0, 0, 0.88, 0.88);
        this.bottomGrad.fillRect(0, rh * 0.54, rw, rh * 0.46);
      }
      const nextPetX = rw * 0.2;
      const nextPetY = rh * 0.47;
      if (this.pet) {
        this.pet.container.setPosition(nextPetX, nextPetY);
      }
      if (this.petZone) {
        this.petZone.setPosition(nextPetX + 18, nextPetY);
        const body = this.petZone.body as Phaser.Physics.Arcade.StaticBody | null;
        body?.updateFromGameObject();
      }
      const nextBossX = rw * 0.81;
      const nextBossY = rh * 0.44;
      if (this.bossImg) {
        this.bossImg.setPosition(nextBossX, nextBossY);
      }
      if (this.bossShadow) {
        this.bossShadow.setPosition(nextBossX, nextBossY + 52);
      }
    };
    this.scale.on("resize", onResize);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off("resize", onResize);
      this.unsubList.forEach((fn) => fn());
      this.unsubList = [];
    });

    this.cameras.main.fadeIn(260, 14, 15, 38);
    bridge.toReact.emit("scene-ready", { scene: "nag" });
  }

  update(_time: number, delta: number) {
    if (this.paused) return;
    if (this.animLevel === "full" && this.bg) {
      this.swayTime += delta * 0.0014;
      this.bg.x = this.baseCenterX + Math.sin(this.swayTime) * 10;
      this.bg.y = this.baseCenterY + Math.cos(this.swayTime * 0.8) * 5;
    }

    if (this.finished || !this.activeBubble || this.activeBubble.destroyed) return;
    this.activeBubble.elapsed += delta;
    this.activeBubble.container.y =
      this.activeBubble.baseY + Math.sin(this.activeBubble.elapsed * 0.005) * 14;
  }

  private patiencePct() {
    return Math.max(0, Math.round(((this.waves.length - this.hits) / Math.max(1, this.waves.length)) * 100));
  }

  private spawnNextWave(bridge: GameBridge) {
    if (this.finished) return;
    if (this.waveIdx >= this.waves.length) {
      this.concludeBattle(bridge, true);
      return;
    }

    const wave = this.waves[this.waveIdx];
    this.waveStartedAt = this.time.now;
    this.waveHadMistake = false;
    const startX = (this.bossImg?.x ?? this.scale.width * 0.78) - 42;
    const baseY = this.scale.height * 0.4;

    bridge.toReact.emit("play-sfx", { name: "nagLaunch" });
    if (this.bossImg) {
      this.tweens.add({
        targets: this.bossImg,
        x: "-=10",
        duration: 110,
        yoyo: true,
      });
    }
    const c = this.add.container(startX, baseY);
    const bubbleText = this.voiceLang === "en" ? wave.nagBubbleEn : wave.nagBubble;
    const txt = this.add
      .text(0, 0, bubbleText, {
        fontFamily: getGameFontFamily(),
        fontSize: "13px",
        fontStyle: "bold",
        color: "#881337",
        align: "center",
        wordWrap: { width: 146 },
        resolution: getDpr(),
      })
      .setOrigin(0.5);
    const b = txt.getBounds();
    const bw = Math.max(114, Math.ceil(b.width) + 22);
    const bh = Math.max(38, Math.ceil(b.height) + 16);

    const bg = this.add.graphics();
    bg.fillStyle(0xfff1f2, 0.97);
    bg.lineStyle(2.5, 0xf43f5e, 1);
    bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 14);
    bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 14);

    c.add([bg, txt]);
    c.setSize(bw, bh);

    this.physics.world.enable(c);
    const body = c.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setVelocityX(-wave.speed * this.chargeSpeedMult);

    const bubbleState: ActiveBubble = {
      container: c,
      wave,
      baseY,
      elapsed: 0,
      destroyed: false,
    };
    this.activeBubble = bubbleState;

    if (this.petZone) {
      this.physics.add.overlap(c, this.petZone, () => {
        if (bubbleState.destroyed || this.finished) return;
        bubbleState.destroyed = true;
        c.destroy();
        this.handleBubbleHitPet(bridge, wave);
      });
    }

    bridge.toReact.emit("nag-wave", {
      waveIndex: this.waveIdx,
      total: this.waves.length,
      wave,
      patiencePct: this.patiencePct(),
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      shield: this.shield,
    });
  }

  private fireCounterBolt(bridge: GameBridge, word: string) {
    if (this.finished || !this.activeBubble || this.activeBubble.destroyed || !this.pet) return;
    const bubble = this.activeBubble;
    const isCorrect = word.toLowerCase() === bubble.wave.correctWord.toLowerCase();

    this.pet.playCastAnim();
    const start = this.pet.getWandTipWorld();
    const headTop = this.pet.getHeadTopWorld();
    const boltColor = isCorrect ? this.pet.getBoltColor() : 0x94a3b8;
    bridge.toReact.emit("play-sfx", { name: isCorrect ? "foxCast" : "buzz" });
    if (isCorrect) {
      const shout = this.waveIdx % 2 === 0 ? "星光反击！" : "把你的唠叨弹回去！";
      spawnComicBubble(this, headTop.x + 12, headTop.y - 4, shout, {
        borderColor: 0xfde047,
        duration: 850,
      });
    }

    const bolt = this.add.circle(start.x, start.y, isCorrect ? 10 : 7, boltColor);
    this.physics.world.enable(bolt);
    const body = bolt.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);

    const angle = Phaser.Math.Angle.Between(start.x, start.y, bubble.container.x, bubble.container.y);
    const speed = isCorrect ? 680 : 520;
    body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);

    const trail = this.add.particles(0, 0, "fx_glow", {
      follow: bolt,
      scale: { start: 0.55, end: 0 },
      alpha: { start: 0.85, end: 0 },
      lifespan: 260,
      frequency: 16,
      tint: boltColor,
      blendMode: Phaser.BlendModes.ADD,
    });

    this.physics.add.overlap(bolt, bubble.container, () => {
      if (!bolt.active) return;
      trail.stop();
      bolt.destroy();
      this.time.delayedCall(300, () => trail.destroy());

      if (!isCorrect) {
        this.waveHadMistake = true;
        const bBody = bubble.container.body as Phaser.Physics.Arcade.Body | null;
        if (bBody) bBody.setVelocityX(-bubble.wave.speed * 1.25);
        this.tweens.add({
          targets: bubble.container,
          angle: { from: -6, to: 6 },
          duration: 70,
          yoyo: true,
        });
        return;
      }

      // 正确击碎气泡！阿糊专属受击音 + 晕眩表情泡泡 + 单词发音后接阿糊惨叫
      if (bubble.destroyed) return;
      bubble.destroyed = true;
      const hitX = bubble.container.x;
      const hitY = bubble.container.y;
      bubble.container.destroy();

      this.hits += 1;
      this.wordResults.push({
        word: bubble.wave.correctWord,
        meaning: bubble.wave.meaningHint,
        correct: !this.waveHadMistake,
        elapsedMs: Math.max(0, Math.round(this.time.now - this.waveStartedAt)),
      });
      const hitLine =
        this.enemyHitLines[this.waveIdx % Math.max(1, this.enemyHitLines.length)] ??
        { zh: "哎哟！弹回来了！", en: "Ouch! It bounced back!" };
      this.waveIdx += 1;
      bridge.toReact.emit("play-sfx", { name: "nagHit" });
      bridge.toReact.emit("play-sfx", { name: "coin" });
      bridge.toReact.emit("character-voice", {
        speaker: "nag",
        text: hitLine.zh,
        enText: hitLine.en,
        enPrefix: bubble.wave.correctWord,
      });
      this.cameras.main.shake(150, 0.01);

      const shatter = this.add.particles(hitX, hitY, "fx_glow", {
        speed: { min: 80, max: 210 },
        scale: { start: 0.85, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: 500,
        tint: [boltColor, 0xfbbf24, 0xffffff],
        blendMode: Phaser.BlendModes.ADD,
        emitting: false,
      });
      shatter.explode(16);
      this.time.delayedCall(600, () => shatter.destroy());

      const coins = this.add.particles(hitX, hitY, "fx_coin", {
        speed: { min: 60, max: 140 },
        angle: { min: 220, max: 320 },
        gravityY: 260,
        scale: { start: 0.55, end: 0.2 },
        alpha: { start: 1, end: 0 },
        lifespan: 700,
        emitting: false,
      });
      coins.explode(5);
      this.time.delayedCall(800, () => coins.destroy());

      if (this.bossImg) {
        this.bossImg.setTint(0xfda4af);
        spawnComicBubble(
          this,
          this.bossImg.x - 16,
          this.bossImg.y - 74,
          this.voiceLang === "en" ? hitLine.en : hitLine.zh,
          {
            borderColor: 0xf43f5e,
            textColor: "#881337",
            duration: 1300,
          },
        );
        this.tweens.add({
          targets: this.bossImg,
          x: "+=14",
          angle: { from: -8, to: 8 },
          duration: 90,
          yoyo: true,
          onComplete: () => {
            this.bossImg?.setAngle(0);
            this.bossImg?.clearTint();
          },
        });
      }

      this.time.delayedCall(1550, () => this.spawnNextWave(bridge));
    });

    this.time.delayedCall(1500, () => {
      if (bolt.active) {
        trail.stop();
        bolt.destroy();
        this.time.delayedCall(300, () => trail.destroy());
      }
    });
  }

  private handleBubbleHitPet(bridge: GameBridge, wave: NagWave) {
    this.timeoutCount += 1;
    this.wrongWords.push({ word: wave.correctWord, meaning: wave.meaningHint });
    this.wordResults.push({
      word: wave.correctWord,
      meaning: wave.meaningHint,
      correct: false,
      elapsedMs: Math.max(0, Math.round(this.time.now - this.waveStartedAt)),
    });
    this.waveIdx += 1;

    if (this.shield > 0) {
      this.shield -= 1;
      if (this.pet) {
        const ht = this.pet.getHeadTopWorld();
        spawnComicBubble(this, ht.x, ht.y, "星光护盾挡住了！", {
          borderColor: 0x38bdf8,
          textColor: "#0c4a6e",
          duration: 1100,
        });
      }
      this.cameras.main.shake(100, 0.005);
      bridge.toReact.emit("play-sfx", { name: "shield" });
      this.time.delayedCall(580, () => this.spawnNextWave(bridge));
      return;
    }

    this.hearts = Math.max(0, this.hearts - 1);

    this.pet?.playHurtAnim();
    if (this.pet) {
      const ht = this.pet.getHeadTopWorld();
      spawnComicBubble(
        this,
        ht.x,
        ht.y,
        getPetHurtBubble(this.ageTier, this.voiceLang, "boss"),
        {
          borderColor: 0xf43f5e,
          textColor: "#881337",
          duration: 1100,
        },
      );
    }
    this.cameras.main.shake(180, 0.012);
    this.cameras.main.flash(220, 244, 63, 94);
    bridge.toReact.emit("play-sfx", { name: "foxHurt" });
    bridge.toReact.emit("character-voice", { speaker: "fox", mood: "hurt" });

    if (this.hearts <= 0) {
      this.time.delayedCall(580, () => this.concludeBattle(bridge, false));
    } else {
      this.time.delayedCall(580, () => this.spawnNextWave(bridge));
    }
  }

  private concludeBattle(bridge: GameBridge, cleared: boolean) {
    if (this.finished) return;
    this.finished = true;

    if (cleared && this.bossImg) {
      bridge.toReact.emit("play-sfx", { name: "nagDefeat" });
      bridge.toReact.emit("play-sfx", { name: "victory" });
      bridge.toReact.emit("character-voice", {
        speaker: "nag",
        text: this.enemyVictoryLine.zh,
        enText: this.enemyVictoryLine.en,
      });
      spawnComicBubble(
        this,
        this.bossImg.x - 16,
        this.bossImg.y - 74,
        this.voiceLang === "en" ? this.enemyVictoryLine.en : this.enemyVictoryLine.zh,
        {
          borderColor: 0xf43f5e,
          textColor: "#881337",
        },
      );
      this.pet?.playHappyJump();
      this.tweens.add({
        targets: this.bossImg,
        x: "+=140",
        y: "-=80",
        angle: 360,
        alpha: 0,
        duration: 650,
        ease: "Quad.easeIn",
      });
    } else {
      bridge.toReact.emit("play-sfx", { name: "defeat" });
    }

    const stars = !cleared ? 0 : this.hearts >= this.maxHearts ? 3 : this.hearts === 2 ? 2 : 1;
    const score = Math.round((this.hits / Math.max(1, this.waves.length)) * 100);

    this.time.delayedCall(780, () => {
      bridge.toReact.emit("battle-result", {
        kind: "nag",
        stageId: this.stageId,
        cleared,
        stars,
        score,
        mistakes: this.maxHearts - this.hearts,
        hearts: this.hearts,
        maxHearts: this.maxHearts,
        wrongCount: this.wrongCount,
        timeoutCount: this.timeoutCount,
        durationSec: Math.max(1, Math.round((this.time.now - this.battleStartedAt) / 1000)),
        hitsCount: this.hits,
        totalBeats: this.waves.length,
        wrongWords: this.wrongWords,
        wordResults: this.wordResults,
      });
    });
  }
}

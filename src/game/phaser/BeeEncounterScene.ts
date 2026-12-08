import type { VoiceLanguage } from "@/lib/gameSettings";
import * as Phaser from "phaser";
import {
  AGE_TIER_META,
  CAMPAIGN_STAGES,
  findCampaignStage,
  getAgeDifficultyProfile,
  getStoryStageBeats,
  isNoPressureCourse,
  type AgeTier,
  type EnemyReactionLine,
} from "../campaign";
import { DAILY_TRIAL_NODE_KEY } from "../dailyTrial";
import { isChapterTwoTopicNode } from "../chapterTwo";
import type { EquippedCosmetics } from "../content/cosmetics";
import {
  ageTierBackdropKey,
  computeGracePct,
  getPetHurtBubble,
  getPetPassive,
  type BeeStoryBeat,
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

export class BeeEncounterScene extends Phaser.Scene {
  private pet?: PhaserPetHandle;
  private beeImg?: Phaser.GameObjects.Image;
  private beeShadow?: Phaser.GameObjects.Ellipse;
  private beeBubbleBg?: Phaser.GameObjects.Graphics;
  private beeBubbleText?: Phaser.GameObjects.Text;
  private chargeRing?: Phaser.GameObjects.Graphics;
  private barBg?: Phaser.GameObjects.Graphics;
  private moodBarFill?: Phaser.GameObjects.Graphics;
  private bottomGrad?: Phaser.GameObjects.Graphics;
  private bg?: Phaser.GameObjects.Image;

  private beats: BeeStoryBeat[] = [];
  private stageId = "ch1_bee_meadow";
  private beatIdx = 0;
  private mistakes = 0;
  private hearts = 3;
  private readonly maxHearts = 3;
  private shield = 0;
  private combo = 0;
  private hintsLeft = 1;
  private liveCoins = 0;
  private chargeSpeedMult = 1;
  private chargeElapsedMs = 0;
  private chargeEmitAcc = 0;
  private eliminatedWords: string[] = [];
  private clue: string | null = null;
  private autoFilledIndices: number[] = [];

  private wrongWords: { word: string; meaning: string; reason: "wrong" | "timeout" }[] = [];
  private wordResults: {
    word: string;
    meaning: string;
    phonetic?: string;
    correct: boolean;
    elapsedMs?: number;
  }[] = [];
  private battleStartedAt = 0;
  private beatStartedAt = 0;
  private beatHadMistake = false;
  private beatHadWrongAnswer = false;
  private wrongCount = 0;
  private timeoutCount = 0;
  private graceRemainingMs = 0;
  private graceTotalMs = 4000;
  private paused = false;
  private inscribeTimer: Phaser.Time.TimerEvent | null = null;
  private locked = false;
  private finished = false;
  private unsubList: (() => void)[] = [];
  private swayTime = 0;
  private baseCenterX = 0;
  private baseCenterY = 0;
  private animLevel: "full" | "reduced" = "full";
  private voiceLang: VoiceLanguage = "zh";
  private ageTier: AgeTier = "campus";
  private noPressureMode = false;
  private enemySpeaker: "bee" | "nag" = "bee";
  private enemyHitLines: EnemyReactionLine[] = CAMPAIGN_STAGES[0].enemyHitLines;
  private enemyMissLine: EnemyReactionLine = CAMPAIGN_STAGES[0].enemyMissLine;
  private enemyVictoryLine: EnemyReactionLine = CAMPAIGN_STAGES[0].enemyVictoryLine;

  constructor() {
    super("BeeEncounterScene");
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
    this.noPressureMode = isNoPressureCourse(courseCode);
    const petName = (this.registry.get("petName") as string) ?? "Lumi";
    const petSpecies = (this.registry.get("petSpecies") as string) ?? "fox";
    const stageId = (this.registry.get("stageId") as string | undefined) ?? "ch1_bee_meadow";
    const customBeats = this.registry.get("customBeats") as BeeStoryBeat[] | null | undefined;
    const isCustomEncounter =
      (stageId === DAILY_TRIAL_NODE_KEY || isChapterTwoTopicNode(stageId)) &&
      Array.isArray(customBeats) &&
      customBeats.length > 0;
    const stage = findCampaignStage(
      isCustomEncounter ? AGE_TIER_META[ageTier].firstStageKey : stageId,
    );
    const passive = getPetPassive(petSpecies);
    const ageDiff = getAgeDifficultyProfile(ageTier);

    const resolvedStage = stage ?? CAMPAIGN_STAGES[0];
    this.stageId = isCustomEncounter ? stageId : resolvedStage.key;
    this.enemySpeaker = resolvedStage.enemySpeaker;
    this.enemyHitLines = resolvedStage.enemyHitLines;
    this.enemyMissLine = resolvedStage.enemyMissLine;
    this.enemyVictoryLine = resolvedStage.enemyVictoryLine;
    this.beats = isCustomEncounter
      ? customBeats
      : getStoryStageBeats(this.stageId, courseCode, ageTier, petName);
    this.beatIdx = 0;
    this.mistakes = 0;
    this.hearts = this.maxHearts;
    this.shield = passive.startShield;
    this.combo = 0;
    this.hintsLeft = 1 + passive.extraHints;
    this.liveCoins = 0;
    this.chargeSpeedMult = passive.chargeSpeedMult * ageDiff.chargeSpeedMult;
    this.chargeElapsedMs = 0;
    this.chargeEmitAcc = 0;
    this.eliminatedWords = [];
    this.clue = null;
    this.autoFilledIndices = [];
    this.wrongWords = [];
    this.wordResults = [];
    this.battleStartedAt = this.time.now;
    this.beatStartedAt = this.time.now;
    this.beatHadMistake = false;
    this.beatHadWrongAnswer = false;
    this.wrongCount = 0;
    this.timeoutCount = 0;
    this.graceRemainingMs = 4000;
    this.graceTotalMs = 4000;
    this.paused = false;
    this.inscribeTimer = null;
    this.locked = false;
    this.finished = false;
    this.swayTime = 0;
    this.animLevel = (this.registry.get("animLevel") as "full" | "reduced" | undefined) ?? "full";
    this.voiceLang = (this.registry.get("voiceLang") as VoiceLanguage | undefined) ?? "zh";

    const w = this.scale.width;
    const h = this.scale.height;
    this.baseCenterX = w / 2;
    this.baseCenterY = h / 2;

    // 1. 分龄舞台底图
    const bgKey = ageTierBackdropKey(ageTier, "battle");
    const bg = this.add.image(w / 2, h / 2, this.textures.exists(bgKey) ? bgKey : "bg_battle");
    bg.setScale(Math.max(w / Math.max(1, bg.width), h / Math.max(1, bg.height)) * 1.12);
    this.bg = bg;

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

    const bottomGrad = this.add.graphics();
    bottomGrad.fillGradientStyle(0x0f172a, 0x0f172a, 0x0b0f26, 0x0b0f26, 0, 0, 0.85, 0.85);
    bottomGrad.fillRect(0, h * 0.54, w, h * 0.46);
    this.bottomGrad = bottomGrad;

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

    // 2. 左侧语灵
    const floorY = h * 0.49;
    const pet = createPhaserPet(this, w * 0.24, floorY, cosmetics, 146, petSpecies);
    this.pet = pet;

    // 3. 右侧护蜜小嗡 + 蓄力预警环 + 安抚进度条
    const beeX = w * 0.74;
    const beeY = h * 0.34;
    const beeShadow = this.add.ellipse(beeX, floorY + 24, 82, 16, 0x090d1f, 0.44);
    this.beeShadow = beeShadow;

    this.chargeRing = this.add.graphics();

    const enemyTex =
      resolvedStage.enemyTexture && this.textures.exists(resolvedStage.enemyTexture)
        ? resolvedStage.enemyTexture
        : "monster_bee";
    const beeImg = this.add.image(beeX, beeY, enemyTex);
    beeImg.setScale(128 / Math.max(1, beeImg.height));
    if (enemyTex === "monster_bee") beeImg.setFlipX(true);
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

    const barBg = this.add.graphics();
    barBg.fillStyle(0x0f172a, 0.75);
    barBg.fillRoundedRect(beeX - 54, beeY - 82, 108, 12, 6);
    this.barBg = barBg;
    this.moodBarFill = this.add.graphics();
    this.redrawMoodBar(0);

    this.beeBubbleBg = this.add.graphics();
    this.beeBubbleText = this.add
      .text(beeX - 18, beeY - 114, "", {
        fontFamily: getGameFontFamily(),
        fontSize: "13px",
        fontStyle: "bold",
        color: "#2c221e",
        align: "center",
        lineSpacing: 4,
        wordWrap: { width: 205 },
        resolution: getDpr(),
      })
      .setOrigin(0.5);

    this.emitCurrentBeat(bridge);
    bridge.toReact.emit("play-sfx", {
      name: this.enemySpeaker === "nag" ? "nagLaunch" : "beeBuzz",
    });

    // 4. 监听 React 指令
    this.unsubList.push(
      bridge.toPhaser.on("launch-orb", ({ word }) => {
        if (this.paused) return;
        this.handleOrbLaunch(bridge, word);
      }),
      bridge.toPhaser.on("use-hint", () => {
        if (this.paused) return;
        this.handleUseHint(bridge);
      }),
      bridge.toPhaser.on("advance-beat", () => {
        if (this.inscribeTimer) {
          this.proceedAfterInscribe(bridge);
        }
      }),
      bridge.toPhaser.on("set-paused", ({ paused }) => {
        this.paused = paused;
      }),
      bridge.toPhaser.on("start-scene", (payload) => {
        applyStartScenePayload(this.registry, payload);
        if (payload.scene === "bee") this.scene.restart();
        if (payload.scene === "nag") this.scene.start("NagBubbleScene");
        if (payload.scene === "rebuttal") this.scene.start("RebuttalDuelScene");
        if (payload.scene === "world") this.scene.start("WorldMapScene");
      }),
      bridge.toPhaser.on("update-weak-words", ({ weakWords }) => {
        this.registry.set("weakWords", weakWords);
      }),
      bridge.toPhaser.on("return-to-map", () => {
        this.scene.start("WorldMapScene");
      }),
      bridge.toPhaser.on("update-cosmetics", ({ cosmetics: next }) => {
        this.registry.set("cosmetics", next);
        this.pet?.updateCosmetics(next);
      }),
      bridge.toPhaser.on("update-pet-name", ({ petName: nextName }) => {
        this.registry.set("petName", nextName);
      }),
      bridge.toPhaser.on("update-settings", ({ animLevel, voiceLang }) => {
        if (animLevel) {
          this.animLevel = animLevel;
          this.registry.set("animLevel", animLevel);
        }
        if (voiceLang) {
          this.voiceLang = voiceLang;
          this.registry.set("voiceLang", voiceLang);
          const curBeat = this.beats[this.beatIdx];
          if (curBeat) {
            this.setBeeBubble(
              this.voiceLang === "en" ? curBeat.beeBubbleEn : curBeat.beeBubble,
            );
          }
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
        this.bg.setScale(
          Math.max(rw / Math.max(1, this.bg.width), rh / Math.max(1, this.bg.height)) * 1.12,
        );
      }
      if (this.bottomGrad) {
        this.bottomGrad.clear();
        this.bottomGrad.fillGradientStyle(0x0f172a, 0x0f172a, 0x0b0f26, 0x0b0f26, 0, 0, 0.85, 0.85);
        this.bottomGrad.fillRect(0, rh * 0.54, rw, rh * 0.46);
      }
      const nextFloorY = rh * 0.49;
      const nextBeeX = rw * 0.74;
      const nextBeeY = rh * 0.34;
      if (this.pet) {
        this.pet.container.setPosition(rw * 0.24, nextFloorY);
      }
      if (this.beeImg) {
        this.beeImg.setPosition(nextBeeX, nextBeeY);
      }
      if (this.beeShadow) {
        this.beeShadow.setPosition(nextBeeX, nextFloorY + 24);
      }
      if (this.barBg) {
        this.barBg.clear();
        this.barBg.fillStyle(0x0f172a, 0.75);
        this.barBg.fillRoundedRect(nextBeeX - 54, nextBeeY - 82, 108, 12, 6);
      }
      const total = Math.max(1, this.beats.length);
      this.redrawMoodBar(Math.min(1, this.beatIdx / total));
      const curBeat = this.beats[this.beatIdx];
      if (curBeat) {
        this.setBeeBubble(
          this.voiceLang === "en" ? curBeat.beeBubbleEn : curBeat.beeBubble,
        );
      }
    };
    this.scale.on("resize", onResize);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off("resize", onResize);
      if (this.inscribeTimer) {
        this.inscribeTimer.remove(false);
        this.inscribeTimer = null;
      }
      this.unsubList.forEach((fn) => fn());
      this.unsubList = [];
    });

    this.cameras.main.fadeIn(260, 14, 15, 38);
    bridge.toReact.emit("scene-ready", { scene: "bee" });
  }

  update(_time: number, delta: number) {
    if (this.animLevel !== "reduced" && this.bg) {
      this.swayTime += delta * 0.0012;
      this.bg.x = this.baseCenterX + Math.sin(this.swayTime) * 10;
      this.bg.y = this.baseCenterY + Math.cos(this.swayTime * 0.8) * 5;
    }

    if (this.paused || this.locked || this.finished) return;
    const beat = this.beats[this.beatIdx];
    if (!beat) return;
    const bridge = this.registry.get("bridge") as GameBridge;

    if (this.noPressureMode) {
      this.redrawGentlePulseRing();
      return;
    }

    if (this.graceRemainingMs > 0) {
      const step = Math.min(delta, 100);
      this.graceRemainingMs = Math.max(0, this.graceRemainingMs - step);
      this.chargeEmitAcc += step;
      this.redrawChargeRing(0);
      if (this.chargeEmitAcc >= 120 || this.graceRemainingMs === 0) {
        this.chargeEmitAcc = 0;
        const inGrace = this.graceRemainingMs > 0;
        bridge.toReact.emit("encounter-charge", {
          chargePct: 0,
          remainingMs: inGrace ? Math.ceil(this.graceRemainingMs) : this.currentRemainingMs(),
          inGrace,
          gracePct: computeGracePct(this.graceRemainingMs, this.graceTotalMs),
        });
      }
      return;
    }

    // 切后台时限制单帧 delta，防止回到页面瞬间被秒杀
    const dt = Math.min(delta, 100) * this.chargeSpeedMult;
    this.chargeElapsedMs += dt;
    this.chargeEmitAcc += dt;

    const pct = Math.min(100, Math.round((this.chargeElapsedMs / Math.max(1, beat.chargeMs)) * 100));
    this.redrawChargeRing(pct);

    if (this.chargeElapsedMs >= beat.chargeMs) {
      this.chargeEmitAcc = 0;
      bridge.toReact.emit("encounter-charge", {
        chargePct: 100,
        remainingMs: 0,
        inGrace: false,
        gracePct: 0,
      });
      this.handleBeeDiveAttack(bridge);
      return;
    }

    if (this.chargeEmitAcc >= 100) {
      this.chargeEmitAcc = 0;
      bridge.toReact.emit("encounter-charge", {
        chargePct: pct,
        remainingMs: this.currentRemainingMs(),
        inGrace: false,
        gracePct: 0,
      });
    }
  }

  private currentChargePct(): number {
    const beat = this.beats[this.beatIdx];
    if (!beat) return 0;
    return Math.min(100, Math.round((this.chargeElapsedMs / Math.max(1, beat.chargeMs)) * 100));
  }

  private currentRemainingMs(): number {
    const beat = this.beats[this.beatIdx];
    if (!beat) return 0;
    const remainCharge = Math.max(0, beat.chargeMs - this.chargeElapsedMs);
    return Math.max(0, Math.round(remainCharge / Math.max(0.1, this.chargeSpeedMult)));
  }

  private redrawGentlePulseRing() {
    if (!this.chargeRing || !this.beeImg) return;
    this.chargeRing.clear();
    const pulse = 0.25 + (Math.sin(this.time.now * 0.003) + 1) * 0.16;
    this.chargeRing.lineStyle(3, 0x38bdf8, pulse);
    this.chargeRing.strokeCircle(this.beeImg.x, this.beeImg.y, 62);
  }

  private redrawChargeRing(pct: number) {
    if (!this.chargeRing || !this.beeImg) return;
    this.chargeRing.clear();
    this.chargeRing.lineStyle(2.5, 0x0f172a, 0.35);
    this.chargeRing.strokeCircle(this.beeImg.x, this.beeImg.y, 62);
    if (pct <= 0) return;
    const danger = pct >= 75;
    const color = danger ? 0xf43f5e : pct >= 50 ? 0xfbbf24 : 0x38bdf8;
    const alpha = danger ? 0.65 + Math.sin(this.time.now * 0.012) * 0.25 : 0.72;
    this.chargeRing.lineStyle(danger ? 4.5 : 3.5, color, Math.max(0.25, alpha));
    this.chargeRing.beginPath();
    this.chargeRing.arc(
      this.beeImg.x,
      this.beeImg.y,
      62,
      -Math.PI / 2,
      -Math.PI / 2 + (Math.PI * 2 * pct) / 100,
    );
    this.chargeRing.strokePath();
  }

  private redrawMoodBar(pct: number) {
    if (!this.moodBarFill || !this.beeImg) return;
    const x = this.beeImg.x - 52;
    const y = this.beeImg.y - 80;
    this.moodBarFill.clear();
    if (pct <= 0) return;
    this.moodBarFill.fillStyle(0x34d399, 1);
    this.moodBarFill.fillRoundedRect(x, y, Math.max(10, 104 * pct), 8, 4);
  }

  private setBeeBubble(text: string) {
    if (!this.beeBubbleBg || !this.beeBubbleText || !this.beeImg) return;
    this.beeBubbleText.setText(text);
    const bounds = this.beeBubbleText.getBounds();
    const padX = 14;
    const padY = 9;
    const bw = Math.max(108, Math.ceil(bounds.width) + padX * 2);
    const bh = Math.max(34, Math.ceil(bounds.height) + padY * 2);

    const viewW = this.scale.width || 420;
    const targetCx = this.beeImg.x - 16;
    const cx = Math.min(Math.max(bw / 2 + 12, targetCx), viewW - bw / 2 - 12);
    const minCy = 104 + bh / 2;
    const cy = Math.max(minCy, this.beeImg.y - 78 - bh / 2);
    this.beeBubbleText.setPosition(cx, cy);

    const bx = cx - bw / 2;
    const by = cy - bh / 2;
    const tailX = Math.min(Math.max(bx + 18, this.beeImg.x - 12), bx + bw - 18);

    this.beeBubbleBg.clear();
    this.beeBubbleBg.fillStyle(0xfffbf2, 0.98);
    this.beeBubbleBg.lineStyle(2, 0xf0b44c, 1);
    this.beeBubbleBg.fillRoundedRect(bx, by, bw, bh, 14);
    this.beeBubbleBg.strokeRoundedRect(bx, by, bw, bh, 14);
    this.beeBubbleBg.fillTriangle(
      tailX - 6,
      by + bh - 1,
      tailX + 6,
      by + bh - 1,
      this.beeImg.x - 6,
      by + bh + 9,
    );
    this.beeBubbleBg.lineStyle(2, 0xf0b44c, 1);
    this.beeBubbleBg.lineBetween(tailX - 6, by + bh, this.beeImg.x - 6, by + bh + 9);
    this.beeBubbleBg.lineBetween(tailX + 6, by + bh, this.beeImg.x - 6, by + bh + 9);
  }

  private emitCurrentBeat(bridge: GameBridge, resetPicked = true) {
    const beat = this.beats[this.beatIdx];
    if (!beat) return;
    if (!this.beatStartedAt) this.beatStartedAt = this.time.now;
    this.setBeeBubble(this.voiceLang === "en" ? beat.beeBubbleEn : beat.beeBubble);
    this.redrawMoodBar(this.beatIdx / Math.max(1, this.beats.length));
    const inGrace = this.graceRemainingMs > 0;
    const chargePct = this.currentChargePct();
    const remainingMs = inGrace ? Math.ceil(this.graceRemainingMs) : this.currentRemainingMs();
    const gracePct = computeGracePct(this.graceRemainingMs, this.graceTotalMs);
    this.redrawChargeRing(chargePct);
    bridge.toReact.emit("encounter-beat", {
      beatIndex: this.beatIdx,
      total: this.beats.length,
      beat,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      shield: this.shield,
      combo: this.combo,
      hintsLeft: this.hintsLeft,
      liveCoins: this.liveCoins,
      chargePct,
      remainingMs,
      inGrace,
      gracePct,
      resetPicked,
      eliminatedWords: [...this.eliminatedWords],
      clue: this.clue,
      autoFilledIndices: [...this.autoFilledIndices],
      noPressureMode: this.noPressureMode,
    });
  }

  private recordWrongWord(beat: BeeStoryBeat, reason: "wrong" | "timeout") {
    this.beatHadMistake = true;
    const existing = this.wrongWords.find(
      (w) => w.word.toLowerCase() === beat.targetWord.toLowerCase(),
    );
    if (existing) {
      if (reason === "wrong") existing.reason = "wrong";
      return;
    }
    this.wrongWords.push({ word: beat.targetWord, meaning: beat.meaning, reason });
  }

  private clearTimeoutOnlyWord(beat: BeeStoryBeat) {
    this.wrongWords = this.wrongWords.filter(
      (w) =>
        !(w.word.toLowerCase() === beat.targetWord.toLowerCase() && w.reason === "timeout"),
    );
  }

  private recordBeatResult(beat: BeeStoryBeat, correct: boolean) {
    const elapsedMs = Math.max(0, Math.round(this.time.now - this.beatStartedAt));
    this.wordResults.push({
      word: beat.targetWord,
      meaning: beat.meaning,
      phonetic: beat.phonetic,
      correct,
      elapsedMs,
    });
  }

  private formatHintClue(beat: BeeStoryBeat): string {
    if (beat.mode === "cast") {
      return "💡 听整句发音，看看哪个词最贴合画面";
    }
    const shortMeaning = beat.meaning.split(/[；;]/)[0]?.trim() || beat.meaning;
    return `💡 听一听发音，想想「${shortMeaning}」`;
  }

  private applyDamageToPet(bridge: GameBridge, beeTaunt: string): boolean {
    this.combo = 0;
    if (this.shield > 0) {
      this.shield -= 1;
      bridge.toReact.emit("play-sfx", { name: "shield" });
      if (this.pet) {
        const ht = this.pet.getHeadTopWorld();
        spawnComicBubble(this, ht.x, ht.y, "星光护盾挡住了！", {
          borderColor: 0x38bdf8,
          duration: 1100,
        });
      }
      if (this.beeImg) {
        spawnComicBubble(this, this.beeImg.x - 24, this.beeImg.y - 62, beeTaunt, {
          borderColor: 0xf43f5e,
          textColor: "#881337",
          duration: 1100,
        });
      }
      return false;
    }

    this.hearts = Math.max(0, this.hearts - 1);
    this.pet?.playHurtAnim();
    this.cameras.main.shake(170, 0.011);
    this.cameras.main.flash(200, 244, 63, 94);
    bridge.toReact.emit("play-sfx", { name: "foxHurt" });
    if (this.pet) {
      const ht = this.pet.getHeadTopWorld();
      spawnComicBubble(
        this,
        ht.x,
        ht.y,
        getPetHurtBubble(this.ageTier, this.voiceLang, "story"),
        {
          borderColor: 0xf43f5e,
          textColor: "#881337",
          duration: 1100,
        },
      );
    }
    if (this.beeImg) {
      spawnComicBubble(this, this.beeImg.x - 24, this.beeImg.y - 62, beeTaunt, {
        borderColor: 0xf43f5e,
        textColor: "#881337",
        duration: 1100,
      });
    }
    return this.hearts <= 0;
  }

  private handleBeeDiveAttack(bridge: GameBridge) {
    if (this.locked || this.finished || !this.beeImg || !this.pet) return;
    const beat = this.beats[this.beatIdx];
    if (!beat) return;

    this.locked = true;
    this.timeoutCount += 1;
    this.mistakes += 1;
    this.recordWrongWord(beat, "timeout");
    this.chargeElapsedMs = 0;
    this.redrawChargeRing(0);

    const originX = this.beeImg.x;
    const targetX = this.pet.container.x + 48;
    bridge.toReact.emit("play-sfx", {
      name: this.enemySpeaker === "nag" ? "nagLaunch" : "beeAnnoyed",
    });

    this.tweens.add({
      targets: this.beeImg,
      x: targetX,
      duration: 210,
      ease: "Quad.easeIn",
      yoyo: true,
      onYoyo: () => {
        const diveTaunt =
          this.voiceLang === "en"
            ? this.enemyMissLine.en
            : this.enemySpeaker === "nag"
              ? "蓄力完成！迎面冲来！"
              : "蓄力完成！嗡嗡俯冲！";
        const defeated = this.applyDamageToPet(bridge, diveTaunt);
        if (defeated) {
          this.concludeDefeat(bridge);
        }
      },
      onComplete: () => {
        if (this.beeImg) this.beeImg.x = originX;
        if (this.finished) return;
        this.graceRemainingMs = 2000;
        this.graceTotalMs = 2000;
        this.clue = this.formatHintClue(beat);
        bridge.toReact.emit("speak-text", { text: beat.en, lang: "en-US" });
        this.locked = false;
        this.emitCurrentBeat(bridge, false);
      },
    });
  }

  private handleUseHint(bridge: GameBridge) {
    if (this.locked || this.finished || this.hintsLeft <= 0) return;
    const beat = this.beats[this.beatIdx];
    if (!beat) return;

    if (beat.mode === "cast") {
      const distractor = beat.orbs.find(
        (w) =>
          w.toLowerCase() !== beat.targetWord.toLowerCase() &&
          !this.eliminatedWords.includes(w),
      );
      if (!distractor) return;
      this.hintsLeft -= 1;
      this.eliminatedWords.push(distractor);
      this.clue = `💡 ${beat.phonetic} · 已排除 1 个干扰词`;
      bridge.toReact.emit("play-sfx", { name: "hint" });
      bridge.toReact.emit("speak-text", { text: beat.en, lang: "en-US" });
      this.emitCurrentBeat(bridge, false);
      return;
    }

    const nextHole = beat.spellHoles.find((idx) => !this.autoFilledIndices.includes(idx));
    if (nextHole === undefined) return;
    this.hintsLeft -= 1;
    this.autoFilledIndices.push(nextHole);
    this.clue = `💡 已点亮 1 枚音符符文 · ${beat.phonetic}`;
    bridge.toReact.emit("play-sfx", { name: "hint" });
    bridge.toReact.emit("speak-text", { text: beat.targetWord, lang: "en-US" });
    this.emitCurrentBeat(bridge, false);
    if (this.autoFilledIndices.length >= beat.spellHoles.length) {
      this.time.delayedCall(220, () => {
        if (!this.locked && !this.finished) {
          this.handleOrbLaunch(bridge, beat.targetWord);
        }
      });
    }
  }

  private handleOrbLaunch(bridge: GameBridge, pickedWord: string) {
    if (this.locked || this.finished || !this.pet || !this.beeImg) return;
    const beat = this.beats[this.beatIdx];
    if (!beat) return;

    this.locked = true;
    const start = this.pet.getWandTipWorld();
    const headTop = this.pet.getHeadTopWorld();
    const targetX = this.beeImg.x;
    const targetY = this.beeImg.y;
    const boltColor = this.pet.getBoltColor();
    const isCorrect = pickedWord.trim().toLowerCase() === beat.targetWord.toLowerCase();

    this.pet.playCastAnim();
    bridge.toReact.emit("play-sfx", { name: "foxCast" });
    const castLine =
      beat.mode === "spell" ? "星光咒语·发射！" : this.beatIdx % 2 === 0 ? "看我的星光魔法！" : "咻——接招吧！";
    spawnComicBubble(this, headTop.x + 8, headTop.y - 4, castLine, {
      borderColor: 0xfde047,
      duration: 850,
    });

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

    const endX = isCorrect ? targetX : targetX - 36;
    const endY = isCorrect ? targetY : targetY - 88;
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
      duration: 360,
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
          this.wrongCount += 1;
          this.mistakes += 1;
          this.beatHadWrongAnswer = true;
          this.recordWrongWord(beat, "wrong");
          if (beat.mode === "cast" && !this.eliminatedWords.includes(pickedWord)) {
            this.eliminatedWords.push(pickedWord);
          }

          bridge.toReact.emit("play-sfx", {
            name: this.enemySpeaker === "nag" ? "nagLaunch" : "beeAnnoyed",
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

          const missBubble =
            this.voiceLang === "en" ? this.enemyMissLine.en : this.enemyMissLine.zh;
          const defeated = this.applyDamageToPet(bridge, missBubble);
          if (defeated) {
            this.concludeDefeat(bridge);
            return;
          }

          this.chargeElapsedMs = Math.max(0, this.chargeElapsedMs - 2500);
          this.clue = this.formatHintClue(beat);
          bridge.toReact.emit("speak-text", { text: beat.en, lang: "en-US" });
          this.locked = false;
          this.emitCurrentBeat(bridge, true);
          return;
        }

        // 命中正中！若本拍从未选错（仅曾因读题超时），清除误记的超时弱点词
        if (!this.beatHadWrongAnswer) {
          this.clearTimeoutOnlyWord(beat);
        }
        this.recordBeatResult(beat, !this.beatHadWrongAnswer);
        this.combo += 1;
        const hitCoins = 8 + (this.combo >= 3 ? 4 : 0);
        this.liveCoins += hitCoins;
        const isBigHit = this.combo >= 3 || this.beatIdx === this.beats.length - 1;

        const hitLine =
          this.enemyHitLines[this.beatIdx % this.enemyHitLines.length] ??
          this.enemyHitLines[0];
        if (isBigHit) {
          bridge.toReact.emit("play-sfx", { name: "crit" });
          bridge.toReact.emit("play-sfx", { name: "combo" });
        } else {
          bridge.toReact.emit("play-sfx", {
            name: this.enemySpeaker === "nag" ? "nagHit" : "beeHit",
          });
        }
        bridge.toReact.emit("play-sfx", { name: "coin" });
        bridge.toReact.emit("character-voice", {
          speaker: this.enemySpeaker,
          text: hitLine.zh,
          enText: hitLine.en,
          enPrefix: beat.en,
        });

        spawnComicBubble(
          this,
          targetX - 18,
          targetY - 60,
          this.combo >= 3
            ? `星光共鸣！COMBO x${this.combo}`
            : this.voiceLang === "en"
              ? hitLine.en
              : hitLine.zh,
          {
            borderColor: 0x34d399,
            textColor: "#065f46",
            duration: 1100,
          },
        );
        this.cameras.main.shake(isBigHit ? 140 : 100, isBigHit ? 0.008 : 0.005);

        // 飘起即时金币数字
        const coinPop = this.add
          .text(targetX, targetY - 26, `+${hitCoins} 🪙`, {
            fontFamily: getGameFontFamily(),
            fontSize: "15px",
            fontStyle: "bold",
            color: "#fde047",
            stroke: "#451a03",
            strokeThickness: 4,
            resolution: getDpr(),
          })
          .setOrigin(0.5);
        this.tweens.add({
          targets: coinPop,
          y: targetY - 74,
          alpha: 0,
          duration: 750,
          ease: "Quad.easeOut",
          onComplete: () => coinPop.destroy(),
        });

        const burst = this.add.particles(targetX, targetY, "fx_heart", {
          speed: { min: 45, max: 130 },
          scale: { start: isBigHit ? 0.9 : 0.7, end: 0 },
          alpha: { start: 1, end: 0 },
          lifespan: 700,
          emitting: false,
        });
        burst.explode(isBigHit ? 14 : 10);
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
        coins.explode(isBigHit ? 9 : 6);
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

        // 命中正中！先把英文刻入本章书页
        const hitBeatIndex = this.beatIdx;
        bridge.toReact.emit("beat-inscribed", {
          beatIndex: hitBeatIndex,
          total: this.beats.length,
          en: beat.en,
          zh: beat.zh,
          targetWord: beat.targetWord,
          meaning: beat.meaning,
          phonetic: beat.phonetic,
        });

        this.beatIdx += 1;
        this.eliminatedWords = [];
        this.clue = null;
        this.autoFilledIndices = [];
        this.chargeElapsedMs = 0;
        this.beatStartedAt = this.time.now;
        this.beatHadMistake = false;
        this.beatHadWrongAnswer = false;
        this.redrawChargeRing(0);
        this.redrawMoodBar(this.beatIdx / Math.max(1, this.beats.length));

        if (this.inscribeTimer) {
          this.inscribeTimer.remove(false);
        }
        this.inscribeTimer = this.time.delayedCall(1050, () => {
          this.proceedAfterInscribe(bridge);
        });
      },
    });
  }

  private proceedAfterInscribe(bridge: GameBridge) {
    if (this.inscribeTimer) {
      this.inscribeTimer.remove(false);
      this.inscribeTimer = null;
    }
    if (this.finished) return;
    if (this.beatIdx >= this.beats.length) {
      this.concludeVictory(bridge);
    } else {
      this.graceRemainingMs = 2500;
      this.graceTotalMs = 2500;
      this.beatStartedAt = this.time.now;
      this.locked = false;
      this.emitCurrentBeat(bridge, true);
    }
  }

  private concludeVictory(bridge: GameBridge) {
    if (this.finished) return;
    this.finished = true;
    this.locked = true;
    bridge.toReact.emit("play-sfx", { name: "beeHappy" });
    bridge.toReact.emit("play-sfx", { name: "victory" });
    this.cameras.main.zoomTo(1.06, 420);
    this.pet?.playHappyJump();
    if (this.pet) {
      const ht = this.pet.getHeadTopWorld();
      const ageTierNow = (this.registry.get("ageTier") as AgeTier | undefined) ?? "campus";
      const winText =
        this.voiceLang === "en"
          ? ageTierNow === "fairytale"
            ? "Yay! The page is shining!"
            : "Every phrase locked in—clear!"
          : ageTierNow === "fairytale"
            ? "太好啦，书页完全点亮啦！"
            : "全数命中，顺利通关！";
      spawnComicBubble(
        this,
        ht.x,
        ht.y,
        winText,
        {
          borderColor: 0xfde047,
        },
      );
    }
    if (this.beeImg) {
      spawnComicBubble(
        this,
        this.beeImg.x - 16,
        this.beeImg.y - 68,
        this.voiceLang === "en" ? this.enemyVictoryLine.en : this.enemyVictoryLine.zh,
        {
          borderColor: 0x34d399,
          textColor: "#065f46",
        },
      );
    }
    const stars = this.hearts === this.maxHearts && this.mistakes === 0 ? 3 : this.hearts >= 2 ? 2 : 1;
    const score = Math.max(70, 100 - this.mistakes * 8);
    bridge.toReact.emit("battle-result", {
      kind: "bee",
      stageId: this.stageId,
      cleared: true,
      stars,
      score,
      mistakes: this.mistakes,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      wrongCount: this.wrongCount,
      timeoutCount: this.timeoutCount,
      durationSec: Math.max(1, Math.round((this.time.now - this.battleStartedAt) / 1000)),
      hitsCount: this.beatIdx,
      totalBeats: this.beats.length,
      wrongWords: this.wrongWords,
      wordResults: this.wordResults,
    });
  }

  private concludeDefeat(bridge: GameBridge) {
    if (this.finished) return;
    this.finished = true;
    this.locked = true;
    const currentBeat = this.beats[this.beatIdx];
    if (currentBeat) {
      this.recordBeatResult(currentBeat, false);
    }
    bridge.toReact.emit("play-sfx", { name: "defeat" });
    const score = Math.round((this.beatIdx / Math.max(1, this.beats.length)) * 60);
    this.time.delayedCall(650, () => {
      bridge.toReact.emit("battle-result", {
        kind: "bee",
        stageId: this.stageId,
        cleared: false,
        stars: 0,
        score,
        mistakes: this.mistakes,
        hearts: this.hearts,
        maxHearts: this.maxHearts,
        wrongCount: this.wrongCount,
        timeoutCount: this.timeoutCount,
        durationSec: Math.max(1, Math.round((this.time.now - this.battleStartedAt) / 1000)),
        hitsCount: this.beatIdx,
        totalBeats: this.beats.length,
        wrongWords: this.wrongWords,
        wordResults: this.wordResults,
      });
    });
  }
}

import type { VoiceLanguage } from "@/lib/gameSettings";
import * as Phaser from "phaser";
import {
  CAMPAIGN_STAGES,
  findCampaignStage,
  getRebuttalStageRounds,
  type AgeTier,
  type EnemyReactionLine,
  type RebuttalRound,
} from "../campaign";
import type { EquippedCosmetics } from "../content/cosmetics";
import { ageTierBackdropKey, getPetPassive } from "../phaserData";
import { applyStartScenePayload, type GameBridge } from "./eventBus";
import { createPhaserPet, type PhaserPetHandle } from "./petSprite";
import {
  ensureGameTextures,
  getDpr,
  getGameFontFamily,
  preloadPetAndSpiritTextures,
  spawnComicBubble,
} from "./textures";

export class RebuttalDuelScene extends Phaser.Scene {
  private pet?: PhaserPetHandle;
  private opponentImg?: Phaser.GameObjects.Image;
  private opponentShadow?: Phaser.GameObjects.Ellipse;
  private bubbleBg?: Phaser.GameObjects.Graphics;
  private bubbleText?: Phaser.GameObjects.Text;
  private timerRing?: Phaser.GameObjects.Graphics;
  private barBg?: Phaser.GameObjects.Graphics;
  private stanceBarFill?: Phaser.GameObjects.Graphics;
  private bottomGrad?: Phaser.GameObjects.Graphics;
  private bg?: Phaser.GameObjects.Image;

  private rounds: RebuttalRound[] = [];
  private stageId = "ch2_yt_rebuttal";
  private roundIdx = 0;
  private mistakes = 0;
  private hearts = 3;
  private readonly maxHearts = 3;
  private shield = 0;
  private combo = 0;
  private hintsLeft = 1;
  private chargeSpeedMult = 1;
  private liveCoins = 0;
  private elapsedMs = 0;
  private timerEmitAcc = 0;
  private battleStartedAt = 0;
  private roundStartedAt = 0;
  private wrongCount = 0;
  private timeoutCount = 0;
  private roundHadMistake = false;
  private eliminatedWords: string[] = [];
  private flawRevealed = false;

  private wrongWords: { word: string; meaning: string }[] = [];
  private wordResults: {
    word: string;
    meaning: string;
    phonetic?: string;
    correct: boolean;
    elapsedMs?: number;
  }[] = [];

  private paused = false;
  private locked = false;
  private finished = false;
  private verdictActive = false;
  private unsubList: (() => void)[] = [];
  private swayTime = 0;
  private baseCenterX = 0;
  private baseCenterY = 0;
  private animLevel: "full" | "reduced" = "full";
  private voiceLang: VoiceLanguage = "zh";
  private enemyHitLines: EnemyReactionLine[] = [];
  private enemyMissLine: EnemyReactionLine = {
    zh: "驳回！你的词汇逻辑并不成立！",
    en: "Overruled! That logic does not hold!",
  };
  private enemyVictoryLine: EnemyReactionLine = {
    zh: "逻辑无可辩驳，本席认可你的陈述！",
    en: "Undeniable reasoning—you win this floor!",
  };

  constructor() {
    super("RebuttalDuelScene");
  }

  preload() {
    preloadPetAndSpiritTextures(this);
  }

  create() {
    ensureGameTextures(this);
    const bridge = this.registry.get("bridge") as GameBridge;
    const cosmetics = (this.registry.get("cosmetics") as EquippedCosmetics) ?? {};
    const courseCode = (this.registry.get("courseCode") as string) ?? "high";
    const ageTier = (this.registry.get("ageTier") as AgeTier | undefined) ?? "youth";
    const petName = (this.registry.get("petName") as string) ?? "Lumi";
    const petSpecies = (this.registry.get("petSpecies") as string) ?? "fox";
    const stageId = (this.registry.get("stageId") as string | undefined) ?? "ch2_yt_rebuttal";
    const stage = findCampaignStage(stageId) ?? CAMPAIGN_STAGES.find((s) => s.kind === "rebuttal") ?? CAMPAIGN_STAGES[0];
    const passive = getPetPassive(petSpecies);

    this.stageId = stage.key;
    this.enemyHitLines = stage.enemyHitLines;
    this.enemyMissLine = stage.enemyMissLine;
    this.enemyVictoryLine = stage.enemyVictoryLine;
    this.rounds = getRebuttalStageRounds(this.stageId, courseCode, ageTier, petName);

    this.roundIdx = 0;
    this.mistakes = 0;
    this.hearts = this.maxHearts;
    this.shield = passive.startShield;
    this.combo = 0;
    this.hintsLeft = 1 + passive.extraHints;
    this.chargeSpeedMult = passive.chargeSpeedMult;
    this.liveCoins = 0;
    this.elapsedMs = 0;
    this.timerEmitAcc = 0;
    this.battleStartedAt = this.time.now;
    this.roundStartedAt = this.time.now;
    this.wrongCount = 0;
    this.timeoutCount = 0;
    this.roundHadMistake = false;
    this.eliminatedWords = [];
    this.flawRevealed = false;
    this.wrongWords = [];
    this.wordResults = [];
    this.paused = false;
    this.locked = false;
    this.finished = false;
    this.verdictActive = false;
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
    bg.setTint(0xc7d2fe);
    this.bg = bg;

    const mist = this.add.image(w * 0.5, h * 0.44, "fx_mist");
    mist.setScale(1.6, 1.1);
    mist.setAlpha(0.36);

    const bottomGrad = this.add.graphics();
    bottomGrad.fillGradientStyle(0x0b1126, 0x0b1126, 0x070a1c, 0x070a1c, 0, 0, 0.9, 0.9);
    bottomGrad.fillRect(0, h * 0.52, w, h * 0.48);
    this.bottomGrad = bottomGrad;

    this.add.particles(0, 0, "fx_glow", {
      x: { min: 0, max: w },
      y: { min: h * 0.08, max: h * 0.58 },
      speedY: { min: -16, max: -4 },
      scale: { start: 0.32, end: 0 },
      alpha: { start: 0.72, end: 0 },
      lifespan: 2400,
      frequency: 260,
      tint: [0x38bdf8, 0xfde047],
      blendMode: Phaser.BlendModes.ADD,
    });

    const floorY = h * 0.48;
    const pet = createPhaserPet(this, w * 0.24, floorY, cosmetics, 142, petSpecies);
    this.pet = pet;

    const oppX = w * 0.74;
    const oppY = h * 0.34;
    const opponentShadow = this.add.ellipse(oppX, floorY + 24, 84, 16, 0x090d1f, 0.46);
    this.opponentShadow = opponentShadow;

    this.timerRing = this.add.graphics();

    const texKey = this.textures.exists(stage.enemyTexture) ? stage.enemyTexture : "monster_nag";
    const oppImg = this.add.image(oppX, oppY, texKey);
    oppImg.setScale(128 / Math.max(1, oppImg.height));
    this.opponentImg = oppImg;

    this.tweens.add({
      targets: oppImg,
      y: "-=7",
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    const barBg = this.add.graphics();
    barBg.fillStyle(0x0f172a, 0.78);
    barBg.fillRoundedRect(oppX - 54, oppY - 82, 108, 12, 6);
    this.barBg = barBg;
    this.stanceBarFill = this.add.graphics();
    this.redrawStanceBar(1);

    this.bubbleBg = this.add.graphics();
    this.bubbleText = this.add
      .text(oppX - 18, oppY - 114, "", {
        fontFamily: getGameFontFamily(),
        fontSize: "13px",
        fontStyle: "bold",
        color: "#1e293b",
        align: "center",
        lineSpacing: 4,
        wordWrap: { width: 205 },
        resolution: getDpr(),
      })
      .setOrigin(0.5);

    this.emitCurrentRound(bridge);
    bridge.toReact.emit("play-sfx", { name: "hint" });

    this.unsubList.push(
      bridge.toPhaser.on("submit-rebuttal", ({ word }) => {
        if (this.paused || this.locked || this.verdictActive || this.finished) return;
        this.handleSubmitRebuttal(bridge, word);
      }),
      bridge.toPhaser.on("use-hint", () => {
        if (this.paused || this.locked || this.verdictActive || this.finished) return;
        this.handleUseHint(bridge);
      }),
      bridge.toPhaser.on("advance-rebuttal", () => {
        if (this.finished || !this.verdictActive) return;
        this.proceedNextRound(bridge);
      }),
      bridge.toPhaser.on("set-paused", ({ paused }) => {
        this.paused = paused;
      }),
      bridge.toPhaser.on("start-scene", (payload) => {
        applyStartScenePayload(this.registry, payload);
        if (payload.scene === "rebuttal") this.scene.restart();
        if (payload.scene === "bee") this.scene.start("BeeEncounterScene");
        if (payload.scene === "nag") this.scene.start("NagBubbleScene");
        if (payload.scene === "world") this.scene.start("WorldMapScene");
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
          const r = this.rounds[this.roundIdx];
          if (r) {
            this.setOpponentBubble(
              this.voiceLang === "en" ? r.opponentBubbleEn : r.opponentBubble,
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
        this.bottomGrad.fillGradientStyle(0x0b1126, 0x0b1126, 0x070a1c, 0x070a1c, 0, 0, 0.9, 0.9);
        this.bottomGrad.fillRect(0, rh * 0.52, rw, rh * 0.48);
      }
      const nextFloorY = rh * 0.48;
      const nextOppX = rw * 0.74;
      const nextOppY = rh * 0.34;
      if (this.pet) {
        this.pet.container.setPosition(rw * 0.24, nextFloorY);
      }
      if (this.opponentImg) {
        this.opponentImg.setPosition(nextOppX, nextOppY);
      }
      if (this.opponentShadow) {
        this.opponentShadow.setPosition(nextOppX, nextFloorY + 24);
      }
      if (this.barBg) {
        this.barBg.clear();
        this.barBg.fillStyle(0x0f172a, 0.78);
        this.barBg.fillRoundedRect(nextOppX - 54, nextOppY - 82, 108, 12, 6);
      }
      const total = Math.max(1, this.rounds.length);
      this.redrawStanceBar(Math.max(0, 1 - this.roundIdx / total));
      const curRound = this.rounds[this.roundIdx];
      if (curRound) {
        this.setOpponentBubble(
          this.voiceLang === "en" ? curRound.opponentBubbleEn : curRound.opponentBubble,
        );
      }
    };
    this.scale.on("resize", onResize);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off("resize", onResize);
      this.unsubList.forEach((fn) => fn());
      this.unsubList = [];
    });

    this.cameras.main.fadeIn(260, 10, 14, 34);
    bridge.toReact.emit("scene-ready", { scene: "rebuttal" });
  }

  update(_time: number, delta: number) {
    if (this.animLevel === "full" && !this.paused && !this.finished) {
      this.swayTime += delta * 0.0005;
      const cam = this.cameras.main;
      if (Math.abs(cam.zoom - 1) < 0.01) {
        cam.centerOn(
          this.baseCenterX + Math.sin(this.swayTime) * 4,
          this.baseCenterY + Math.cos(this.swayTime * 0.7) * 2.5,
        );
      }
    }

    if (this.finished || this.paused || this.locked || this.verdictActive) return;

    const round = this.rounds[this.roundIdx];
    if (!round) return;

    this.elapsedMs += Math.min(delta, 100) * this.chargeSpeedMult;
    this.timerEmitAcc += delta;
    const pct = Math.max(0, Math.min(100, Math.round((1 - this.elapsedMs / round.timeLimitMs) * 100)));
    this.drawTimerRing(1 - this.elapsedMs / round.timeLimitMs);

    if (this.timerEmitAcc >= 140) {
      this.timerEmitAcc = 0;
      const bridge = this.registry.get("bridge") as GameBridge;
      bridge.toReact.emit("rebuttal-timer", { timePct: pct });
    }

    if (this.elapsedMs >= round.timeLimitMs) {
      const bridge = this.registry.get("bridge") as GameBridge;
      this.handleRoundTimeout(bridge, round);
    }
  }

  private drawTimerRing(remainRatio: number) {
    if (!this.timerRing || !this.opponentImg) return;
    this.timerRing.clear();
    const clamped = Math.max(0, Math.min(1, remainRatio));
    const color = clamped < 0.3 ? 0xf43f5e : clamped < 0.6 ? 0xf59e0b : 0x38bdf8;
    const x = this.opponentImg.x;
    const y = this.opponentImg.y;
    this.timerRing.lineStyle(4, 0x0f172a, 0.5);
    this.timerRing.strokeCircle(x, y, 68);
    if (clamped > 0.01) {
      this.timerRing.lineStyle(5, color, 0.95);
      this.timerRing.beginPath();
      this.timerRing.arc(
        x,
        y,
        68,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * clamped,
        false,
      );
      this.timerRing.strokePath();
    }
  }

  private redrawStanceBar(ratio: number) {
    if (!this.stanceBarFill || !this.opponentImg) return;
    const x = this.opponentImg.x - 54;
    const y = this.opponentImg.y - 82;
    this.stanceBarFill.clear();
    const fillW = Math.max(0, Math.round(108 * Math.max(0, Math.min(1, ratio))));
    if (fillW > 0) {
      this.stanceBarFill.fillStyle(ratio > 0.4 ? 0x38bdf8 : 0xf43f5e, 1);
      this.stanceBarFill.fillRoundedRect(x, y, fillW, 12, 6);
    }
  }

  private setOpponentBubble(text: string) {
    if (!this.bubbleText || !this.bubbleBg || !this.opponentImg) return;
    this.bubbleText.setText(text);
    const bounds = this.bubbleText.getBounds();
    const bw = Math.min(230, Math.max(120, Math.ceil(bounds.width) + 24));
    const bh = Math.max(42, Math.ceil(bounds.height) + 18);
    const cx = Math.max(
      bw / 2 + 12,
      Math.min(this.scale.width - bw / 2 - 12, this.opponentImg.x - 16),
    );
    const cy = Math.max(96, this.opponentImg.y - 118);

    this.bubbleText.setPosition(cx, cy);
    this.bubbleBg.clear();
    this.bubbleBg.fillStyle(0xf8fafc, 0.96);
    this.bubbleBg.lineStyle(2.5, 0x38bdf8, 1);
    this.bubbleBg.fillRoundedRect(cx - bw / 2, cy - bh / 2, bw, bh, 14);
    this.bubbleBg.strokeRoundedRect(cx - bw / 2, cy - bh / 2, bw, bh, 14);
  }

  private emitCurrentRound(bridge: GameBridge) {
    const round = this.rounds[this.roundIdx];
    if (!round) return;
    this.elapsedMs = 0;
    this.timerEmitAcc = 0;
    this.battleStartedAt = this.time.now;
    this.roundStartedAt = this.time.now;
    this.wrongCount = 0;
    this.timeoutCount = 0;
    this.roundHadMistake = false;
    this.eliminatedWords = [];
    this.flawRevealed = false;
    this.verdictActive = false;
    this.locked = false;

    this.setOpponentBubble(this.voiceLang === "en" ? round.opponentBubbleEn : round.opponentBubble);
    this.redrawStanceBar((this.rounds.length - this.roundIdx) / Math.max(1, this.rounds.length));

    bridge.toReact.emit("rebuttal-round", {
      roundIndex: this.roundIdx,
      total: this.rounds.length,
      round,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      shield: this.shield,
      combo: this.combo,
      hintsLeft: this.hintsLeft,
      liveCoins: this.liveCoins,
      timePct: 100,
      eliminatedWords: this.eliminatedWords,
      flawRevealed: this.flawRevealed,
    });
  }

  private handleUseHint(bridge: GameBridge) {
    const round = this.rounds[this.roundIdx];
    if (!round || this.hintsLeft <= 0) return;

    const candidates = round.options.filter(
      (opt) =>
        opt.toLowerCase() !== round.targetWord.toLowerCase() &&
        !this.eliminatedWords.includes(opt),
    );
    if (candidates.length === 0 && this.flawRevealed) return;

    this.hintsLeft -= 1;
    this.flawRevealed = true;
    if (candidates.length > 0) {
      this.eliminatedWords = [...this.eliminatedWords, candidates[0]];
    }
    bridge.toReact.emit("play-sfx", { name: "hint" });
    this.pet?.playEmoteBounce();

    const pct = Math.max(0, Math.min(100, Math.round((1 - this.elapsedMs / round.timeLimitMs) * 100)));
    bridge.toReact.emit("rebuttal-round", {
      roundIndex: this.roundIdx,
      total: this.rounds.length,
      round,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      shield: this.shield,
      combo: this.combo,
      hintsLeft: this.hintsLeft,
      liveCoins: this.liveCoins,
      timePct: pct,
      eliminatedWords: this.eliminatedWords,
      flawRevealed: this.flawRevealed,
    });
  }

  private handleSubmitRebuttal(bridge: GameBridge, word: string) {
    const round = this.rounds[this.roundIdx];
    if (!round) return;
    this.locked = true;

    const correct = word.trim().toLowerCase() === round.targetWord.toLowerCase();
    if (correct) {
      this.combo += 1;
      this.liveCoins += 10 + Math.min(3, this.combo - 1) * 3;
      this.wordResults.push({
        word: round.targetWord,
        meaning: round.meaning,
        phonetic: round.phonetic,
        correct: !this.roundHadMistake,
        elapsedMs: Math.round(this.time.now - this.roundStartedAt),
      });

      this.pet?.playCastAnim();
      bridge.toReact.emit("play-sfx", { name: "foxCast" });
      this.fireRebuttalBeam(bridge, round);
      return;
    }

    // 答错扣盾/扣心
    this.mistakes += 1;
    this.wrongCount += 1;
    this.combo = 0;
    this.roundHadMistake = true;
    if (!this.eliminatedWords.includes(word)) {
      this.eliminatedWords = [...this.eliminatedWords, word];
    }
    if (!this.wrongWords.some((w) => w.word === round.targetWord)) {
      this.wrongWords.push({ word: round.targetWord, meaning: round.meaning });
    }

    if (this.shield > 0) {
      this.shield -= 1;
      bridge.toReact.emit("play-sfx", { name: "hint" });
      if (this.pet) {
        const ht = this.pet.getHeadTopWorld();
        spawnComicBubble(this, ht.x, ht.y, "🛡️ 护盾抵消质疑！", { borderColor: 0x38bdf8 });
      }
    } else {
      this.hearts = Math.max(0, this.hearts - 1);
      this.pet?.playHurtAnim();
      this.cameras.main.shake(180, 0.008);
      bridge.toReact.emit("play-sfx", { name: "hurt" });
    }

    if (this.opponentImg) {
      spawnComicBubble(
        this,
        this.opponentImg.x - 16,
        this.opponentImg.y - 52,
        this.voiceLang === "en" ? this.enemyMissLine.en : this.enemyMissLine.zh,
        { borderColor: 0xf43f5e, textColor: "#9f1239" },
      );
    }

    if (this.hearts <= 0) {
      this.wordResults.push({
        word: round.targetWord,
        meaning: round.meaning,
        phonetic: round.phonetic,
        correct: false,
        elapsedMs: Math.round(this.time.now - this.roundStartedAt),
      });
      this.concludeDefeat(bridge);
      return;
    }

    const pct = Math.max(0, Math.min(100, Math.round((1 - this.elapsedMs / round.timeLimitMs) * 100)));
    this.locked = false;
    bridge.toReact.emit("rebuttal-round", {
      roundIndex: this.roundIdx,
      total: this.rounds.length,
      round,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      shield: this.shield,
      combo: this.combo,
      hintsLeft: this.hintsLeft,
      liveCoins: this.liveCoins,
      timePct: pct,
      eliminatedWords: this.eliminatedWords,
      flawRevealed: true,
    });
  }

  private handleRoundTimeout(bridge: GameBridge, round: RebuttalRound) {
    this.locked = true;
    this.mistakes += 1;
    this.timeoutCount += 1;
    this.combo = 0;
    this.roundHadMistake = true;
    if (!this.wrongWords.some((w) => w.word === round.targetWord)) {
      this.wrongWords.push({ word: round.targetWord, meaning: round.meaning });
    }
    this.wordResults.push({
      word: round.targetWord,
      meaning: round.meaning,
      phonetic: round.phonetic,
      correct: false,
      elapsedMs: round.timeLimitMs,
    });

    if (this.shield > 0) {
      this.shield -= 1;
    } else {
      this.hearts = Math.max(0, this.hearts - 1);
      this.pet?.playHurtAnim();
      this.cameras.main.shake(180, 0.008);
    }
    bridge.toReact.emit("play-sfx", { name: "hurt" });

    if (this.hearts <= 0) {
      this.concludeDefeat(bridge);
      return;
    }

    this.verdictActive = true;
    this.roundIdx += 1;
    bridge.toReact.emit("rebuttal-verdict", {
      roundIndex: this.roundIdx - 1,
      total: this.rounds.length,
      wonRound: false,
      targetWord: round.targetWord,
      phonetic: round.phonetic,
      meaning: round.meaning,
      counterEn: round.counterEn,
      counterZh: round.counterZh,
      verdictZh: round.verdictZh,
    });
  }

  private fireRebuttalBeam(bridge: GameBridge, round: RebuttalRound) {
    if (!this.pet || !this.opponentImg) return;
    const start = this.pet.getWandTipWorld();
    const tx = this.opponentImg.x;
    const ty = this.opponentImg.y;

    const beam = this.add.circle(start.x, start.y, 12, 0x38bdf8, 0.96);
    beam.setStrokeStyle(3, 0xfef08a, 1);
    beam.setDepth(25);

    this.tweens.add({
      targets: beam,
      x: tx,
      y: ty,
      scale: 1.35,
      duration: 280,
      ease: "Cubic.easeOut",
      onComplete: () => {
        beam.destroy();
        if (this.opponentImg) {
          this.tweens.add({
            targets: this.opponentImg,
            x: tx + 10,
            duration: 70,
            yoyo: true,
            repeat: 1,
          });
        }
        const hitLine = this.enemyHitLines[this.roundIdx % Math.max(1, this.enemyHitLines.length)];
        if (this.opponentImg && hitLine) {
          spawnComicBubble(
            this,
            this.opponentImg.x - 16,
            this.opponentImg.y - 54,
            this.voiceLang === "en" ? hitLine.en : hitLine.zh,
            { borderColor: 0x38bdf8, textColor: "#0c4a6e" },
          );
        }
        if (this.pet) {
          const ht = this.pet.getHeadTopWorld();
          spawnComicBubble(
            this,
            ht.x,
            ht.y,
            this.voiceLang === "en" ? "⚡ Objection sustained!" : "⚡ 逻辑击破！",
            { borderColor: 0xfde047 },
          );
        }
        bridge.toReact.emit("play-sfx", { name: "hit" });
        this.redrawStanceBar((this.rounds.length - (this.roundIdx + 1)) / Math.max(1, this.rounds.length));

        this.verdictActive = true;
        this.roundIdx += 1;
        bridge.toReact.emit("rebuttal-verdict", {
          roundIndex: this.roundIdx - 1,
          total: this.rounds.length,
          wonRound: true,
          targetWord: round.targetWord,
          phonetic: round.phonetic,
          meaning: round.meaning,
          counterEn: round.counterEn,
          counterZh: round.counterZh,
          verdictZh: round.verdictZh,
        });
      },
    });
  }

  private proceedNextRound(bridge: GameBridge) {
    if (this.finished) return;
    if (this.roundIdx >= this.rounds.length) {
      this.concludeVictory(bridge);
    } else {
      this.emitCurrentRound(bridge);
    }
  }

  private concludeVictory(bridge: GameBridge) {
    if (this.finished) return;
    this.finished = true;
    this.locked = true;
    bridge.toReact.emit("play-sfx", { name: "victory" });
    this.cameras.main.zoomTo(1.06, 420);
    this.pet?.playHappyJump();
    if (this.opponentImg) {
      spawnComicBubble(
        this,
        this.opponentImg.x - 16,
        this.opponentImg.y - 64,
        this.voiceLang === "en" ? this.enemyVictoryLine.en : this.enemyVictoryLine.zh,
        { borderColor: 0x34d399, textColor: "#065f46" },
      );
    }
    const stars = this.hearts === this.maxHearts && this.mistakes === 0 ? 3 : this.hearts >= 2 ? 2 : 1;
    const score = Math.max(70, 100 - this.mistakes * 8);
    bridge.toReact.emit("battle-result", {
      kind: "rebuttal",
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
      hitsCount: this.rounds.length,
      totalBeats: this.rounds.length,
      wrongWords: this.wrongWords,
      wordResults: this.wordResults,
    });
  }

  private concludeDefeat(bridge: GameBridge) {
    if (this.finished) return;
    this.finished = true;
    this.locked = true;
    bridge.toReact.emit("play-sfx", { name: "defeat" });
    const score = Math.round((this.roundIdx / Math.max(1, this.rounds.length)) * 60);
    this.time.delayedCall(600, () => {
      bridge.toReact.emit("battle-result", {
        kind: "rebuttal",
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
        hitsCount: this.roundIdx,
        totalBeats: this.rounds.length,
        wrongWords: this.wrongWords,
        wordResults: this.wordResults,
      });
    });
  }
}

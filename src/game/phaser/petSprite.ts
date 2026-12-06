import * as Phaser from "phaser";
import type { EquippedCosmetics } from "../content/cosmetics";
import { PHASER_COSMETIC_VISUALS } from "../phaserData";
import { ensureGameTextures } from "./textures";

export type PhaserPetHandle = {
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  updateCosmetics: (cosmetics: EquippedCosmetics) => void;
  setSpecies: (species: string) => void;
  setFacing: (dir: "left" | "right") => void;
  playCastAnim: () => void;
  playHappyJump: () => void;
  playEmoteBounce: () => void;
  playHurtAnim: () => void;
  walkTo: (
    tx: number,
    ty: number,
    onArrive?: () => void,
    onStep?: () => void,
  ) => void;
  stopWalk: () => void;
  getWandTipWorld: () => { x: number; y: number };
  getHeadTopWorld: () => { x: number; y: number };
  getBoltColor: () => number;
};

function speciesTextureKey(scene: Phaser.Scene, species: string): string {
  const mapped: Record<string, string> = {
    owl: "pet_owl",
    unicorn: "pet_unicorn",
    celestial: "pet_celestial",
    bee_spirit: "monster_bee",
    nag_spirit: "monster_nag",
    firefly_spirit: "spirit_firefly",
    clock_spirit: "spirit_clock",
    cipher_spirit: "spirit_cipher",
    riddle_spirit: "spirit_riddle",
    tribunal_spirit: "spirit_tribunal",
    hallway_cat_spirit: "boss_cat",
    proctor_spirit: "boss_teacher",
    witness_spirit: "boss_principal",
    advocate_spirit: "boss_examiner",
    airport_spirit: "pet_owl",
    seminar_spirit: "boss_principal",
    diplomat_spirit: "boss_teacher",
    summit_spirit: "boss_examiner",
    dragon: "pet_dragon",
    cat: "pet_cat",
  };
  const key = mapped[species];
  if (key && scene.textures.exists(key)) return key;
  return "pet_fox";
}

export function createPhaserPet(
  scene: Phaser.Scene,
  x: number,
  y: number,
  initialCosmetics: EquippedCosmetics,
  targetHeight = 148,
  species = "fox",
): PhaserPetHandle {
  ensureGameTextures(scene);

  let currentCosmetics = { ...initialCosmetics };
  let facing: "left" | "right" = "right";
  const container = scene.add.container(x, y);

  // 底层阴影贴合地面
  const shadow = scene.add.ellipse(0, targetHeight * 0.45, targetHeight * 0.62, 16, 0x090d1f, 0.44);
  container.add(shadow);

  // 粒子光环发射器
  let auraEmitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  const starRing = scene.add.graphics();
  container.add(starRing);

  // 语灵主体（按 species 匹配贴图）
  const sprite = scene.add.image(0, 0, speciesTextureKey(scene, species));
  const baseScale = targetHeight / Math.max(1, sprite.height);
  sprite.setScale(baseScale);
  container.add(sprite);

  // 颈饰/披风丝带图形层（落在颈部下方，随装扮实时变色）
  const neckRibbon = scene.add.graphics();
  container.add(neckRibbon);

  // 高清水彩画风头饰贴图（稳稳落在头顶，不横压双耳）
  const hatBaseOffsetX = -targetHeight * 0.02;
  const hatBaseOffsetY = -targetHeight * 0.43;
  const hatBaseScale = targetHeight / 235;
  const hatImg = scene.add.image(hatBaseOffsetX, hatBaseOffsetY, "hat_head_straw_hat");
  hatImg.setScale(hatBaseScale);
  hatImg.setAngle(-6);
  hatImg.setVisible(false);
  container.add(hatImg);

  // 星杖尖端微光粒子
  const wandLocalX = targetHeight * 0.31;
  const wandLocalY = -targetHeight * 0.14;
  const wandEmitter = scene.add.particles(wandLocalX, wandLocalY, "fx_glow", {
    speed: { min: 6, max: 18 },
    scale: { start: 0.35, end: 0 },
    alpha: { start: 0.78, end: 0 },
    lifespan: 650,
    frequency: 160,
    blendMode: Phaser.BlendModes.ADD,
    tint: 0xfde047,
  });
  container.add(wandEmitter);

  // 轻柔呼吸待机动画（头饰与身体同步轻浮，保持等比不扁塌）
  let breathTween: Phaser.Tweens.Tween | null = null;
  function startBreathTween(scale: number) {
    if (breathTween) {
      breathTween.stop();
      breathTween = null;
    }
    sprite.y = 0;
    breathTween = scene.tweens.add({
      targets: sprite,
      scaleY: { from: scale, to: scale * 1.028 },
      y: "-=3",
      duration: 1450,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }
  startBreathTween(baseScale);
  scene.tweens.add({
    targets: hatImg,
    y: hatBaseOffsetY - 3,
    duration: 1450,
    yoyo: true,
    repeat: -1,
    ease: "Sine.easeInOut",
  });

  function drawNeckCosmetic(neckKey?: string | null) {
    neckRibbon.clear();
    if (!neckKey) return;
    const visual = PHASER_COSMETIC_VISUALS[neckKey];
    if (!visual) return;
    const yOff = -targetHeight * 0.03;
    const tailDir = facing === "left" ? 1 : -1;
    // 贴合颈线的柔和弧形丝带，避免胸前生硬横条
    neckRibbon.lineStyle(5, visual.color, 0.92);
    neckRibbon.beginPath();
    neckRibbon.moveTo(-targetHeight * 0.11, yOff - 2);
    neckRibbon.lineTo(0, yOff + 4);
    neckRibbon.lineTo(targetHeight * 0.11, yOff - 2);
    neckRibbon.strokePath();
    // 飘动领巾尾摆
    neckRibbon.fillStyle(visual.color, 0.9);
    neckRibbon.fillTriangle(
      tailDir * targetHeight * 0.06,
      yOff + 3,
      tailDir * targetHeight * 0.21,
      yOff + 14,
      tailDir * targetHeight * 0.02,
      yOff + 13,
    );
    // 小巧星芒徽扣点缀在绳结处
    neckRibbon.fillStyle(visual.accent, 0.95);
    neckRibbon.fillCircle(tailDir * targetHeight * 0.04, yOff + 4, 3.5);
  }

  function setFacing(dir: "left" | "right") {
    facing = dir;
    const isLeft = dir === "left";
    sprite.setFlipX(isLeft);
    hatImg.setFlipX(isLeft);
    hatImg.x = isLeft ? -hatBaseOffsetX : hatBaseOffsetX;
    hatImg.setAngle(isLeft ? 6 : -6);
    wandEmitter.setPosition(isLeft ? -wandLocalX : wandLocalX, wandLocalY);
    drawNeckCosmetic(currentCosmetics.neck);
  }

  function setSpecies(nextSpecies: string) {
    const texKey = speciesTextureKey(scene, nextSpecies);
    sprite.setTexture(texKey);
    const nextScale = targetHeight / Math.max(1, sprite.height);
    sprite.setScale(nextScale);
    startBreathTween(nextScale);
  }

  function applyAura(auraKey?: string | null) {
    if (auraEmitter) {
      auraEmitter.destroy();
      auraEmitter = null;
    }
    starRing.clear();

    if (auraKey === "aura_sakura") {
      auraEmitter = scene.add.particles(0, -targetHeight * 0.35, "fx_petal", {
        x: { min: -55, max: 55 },
        y: { min: -10, max: 30 },
        speedY: { min: 18, max: 42 },
        speedX: { min: -18, max: 18 },
        rotate: { min: 0, max: 360 },
        scale: { start: 0.75, end: 0.25 },
        alpha: { start: 0.9, end: 0 },
        lifespan: 1800,
        frequency: 170,
      });
      container.addAt(auraEmitter, 1);
    } else if (auraKey === "aura_star_ring") {
      starRing.lineStyle(2.5, 0xfde047, 0.72);
      starRing.strokeCircle(0, 4, targetHeight * 0.45);
      starRing.lineStyle(1.8, 0x38bdf8, 0.55);
      starRing.strokeCircle(0, 4, targetHeight * 0.52);
      auraEmitter = scene.add.particles(0, 4, "fx_glow", {
        emitZone: {
          type: "edge",
          source: new Phaser.Geom.Circle(0, 0, targetHeight * 0.48),
          quantity: 16,
        },
        scale: { start: 0.35, end: 0 },
        alpha: { start: 0.85, end: 0 },
        lifespan: 700,
        frequency: 90,
        tint: [0xfde047, 0x38bdf8],
        blendMode: Phaser.BlendModes.ADD,
      });
      container.addAt(auraEmitter, 1);
    } else if (auraKey === "aura_campfire") {
      auraEmitter = scene.add.particles(0, targetHeight * 0.25, "fx_glow", {
        x: { min: -46, max: 46 },
        speedY: { min: -35, max: -12 },
        speedX: { min: -12, max: 12 },
        scale: { start: 0.4, end: 0 },
        alpha: { start: 0.75, end: 0 },
        lifespan: 1400,
        frequency: 180,
        tint: [0xfbbf24, 0xf97316],
        blendMode: Phaser.BlendModes.ADD,
      });
      container.addAt(auraEmitter, 1);
    }
  }

  function updateCosmetics(next: EquippedCosmetics) {
    currentCosmetics = { ...next };
    const headTexKey = currentCosmetics.head ? `hat_${currentCosmetics.head}` : "";
    if (headTexKey && scene.textures.exists(headTexKey)) {
      hatImg.setTexture(headTexKey);
      hatImg.setVisible(true);
    } else {
      hatImg.setVisible(false);
    }
    applyAura(currentCosmetics.aura);
    drawNeckCosmetic(currentCosmetics.neck);
    const handVisual = currentCosmetics.hand ? PHASER_COSMETIC_VISUALS[currentCosmetics.hand] : null;
    wandEmitter.setParticleTint(handVisual?.color ?? 0xfde047);
  }

  updateCosmetics(currentCosmetics);

  function playCastAnim() {
    const lungeX = facing === "left" ? -14 : 14;
    scene.tweens.add({
      targets: container,
      x: container.x + lungeX,
      scaleX: 1.08,
      scaleY: 0.94,
      duration: 120,
      yoyo: true,
      ease: "Back.easeOut",
    });
  }

  function playHappyJump() {
    scene.tweens.add({
      targets: container,
      y: "-=26",
      duration: 210,
      yoyo: true,
      ease: "Quad.easeOut",
    });
    const hearts = scene.add.particles(container.x, container.y - targetHeight * 0.45, "fx_heart", {
      speedY: { min: -60, max: -30 },
      speedX: { min: -25, max: 25 },
      scale: { start: 0.65, end: 0.2 },
      alpha: { start: 1, end: 0 },
      lifespan: 800,
      emitting: false,
    });
    hearts.setDepth(30);
    hearts.explode(6);
    scene.time.delayedCall(900, () => hearts.destroy());
  }

  function playEmoteBounce() {
    scene.tweens.add({
      targets: container,
      scaleX: 1.07,
      scaleY: 1.07,
      duration: 140,
      yoyo: true,
      ease: "Sine.easeOut",
    });
  }

  function playHurtAnim() {
    sprite.setTint(0xfca5a5);
    scene.tweens.add({
      targets: container,
      x: "-=14",
      duration: 90,
      yoyo: true,
      repeat: 1,
      onComplete: () => sprite.clearTint(),
    });
  }

  let activeWalkTween: Phaser.Tweens.Tween | null = null;
  let activeHopTween: Phaser.Tweens.Tween | null = null;
  let activeStepTimer: Phaser.Time.TimerEvent | null = null;

  function stopCurrentWalk() {
    if (activeWalkTween) {
      activeWalkTween.stop();
      activeWalkTween = null;
    }
    if (activeHopTween) {
      activeHopTween.stop();
      activeHopTween = null;
    }
    if (activeStepTimer) {
      activeStepTimer.remove(false);
      activeStepTimer = null;
    }
    sprite.y = 0;
    hatImg.y = hatBaseOffsetY;
  }

  function walkTo(tx: number, ty: number, onArrive?: () => void, onStep?: () => void) {
    stopCurrentWalk();
    if (Math.abs(tx - container.x) > 4) {
      setFacing(tx < container.x ? "left" : "right");
    }

    const dist = Phaser.Math.Distance.Between(container.x, container.y, tx, ty);
    if (dist < 6) {
      onArrive?.();
      return;
    }

    const duration = Math.max(320, Math.min(3200, dist * 3.2));
    activeWalkTween = scene.tweens.add({
      targets: container,
      x: tx,
      y: ty,
      duration,
      ease: "Sine.easeInOut",
      onComplete: () => {
        stopCurrentWalk();
        onArrive?.();
      },
    });

    // 奔跑轻盈弹跳
    const hops = Math.max(2, Math.round(duration / 180));
    activeHopTween = scene.tweens.add({
      targets: [sprite, hatImg],
      y: "-=14",
      duration: duration / (hops * 2),
      yoyo: true,
      repeat: hops - 1,
      ease: "Sine.easeOut",
    });

    // 脚步尘土粒子与踏步音
    activeStepTimer = scene.time.addEvent({
      delay: 210,
      repeat: Math.max(0, Math.floor(duration / 210) - 1),
      callback: () => {
        onStep?.();
        const dust = scene.add.particles(container.x, container.y + targetHeight * 0.42, "fx_dust", {
          speedX: { min: -24, max: 24 },
          speedY: { min: -18, max: -4 },
          scale: { start: 0.7, end: 0.1 },
          alpha: { start: 0.65, end: 0 },
          lifespan: 340,
          emitting: false,
        });
        dust.setDepth(Math.max(1, container.depth - 1));
        dust.explode(3);
        scene.time.delayedCall(380, () => dust.destroy());
      },
    });
  }

  function getWandTipWorld() {
    const sign = facing === "left" ? -1 : 1;
    return {
      x: container.x + sign * wandLocalX,
      y: container.y + wandLocalY,
    };
  }

  function getHeadTopWorld() {
    return {
      x: container.x,
      y: container.y - targetHeight * 0.62,
    };
  }

  function getBoltColor() {
    const handVisual = currentCosmetics.hand ? PHASER_COSMETIC_VISUALS[currentCosmetics.hand] : null;
    return handVisual?.color ?? 0xfde047;
  }

  return {
    container,
    sprite,
    updateCosmetics,
    setSpecies,
    setFacing,
    playCastAnim,
    playHappyJump,
    playEmoteBounce,
    playHurtAnim,
    walkTo,
    stopWalk: stopCurrentWalk,
    getWandTipWorld,
    getHeadTopWorld,
    getBoltColor,
  };
}

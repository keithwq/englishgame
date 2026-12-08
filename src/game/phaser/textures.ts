import { withBasePath } from "@/lib/basePath";
import * as Phaser from "phaser";
import { clampBubblePosition, type BubbleRect } from "../phaserData";

const activeBubbleRects = new WeakMap<Phaser.Scene, Set<BubbleRect>>();

const PET_PNG_PRELOADS: [string, string][] = [
  ["pet_dragon", "/game-art/v9/pet-dragon.png"],
  ["pet_owl", "/game-art/v9/pet-owl.png"],
  ["pet_unicorn", "/game-art/v9/pet-unicorn.png"],
];

const PET_SVG_PRELOADS: [string, string][] = [
  ["pet_cat", "/game-art/v9/pet-cat.svg"],
  ["pet_celestial", "/game-art/v9/pet-celestial.svg"],
  ["spirit_firefly", "/game-art/v9/spirit-firefly.svg"],
  ["spirit_clock", "/game-art/v9/spirit-clock.svg"],
  ["spirit_cipher", "/game-art/v9/spirit-cipher.svg"],
  ["spirit_riddle", "/game-art/v9/spirit-riddle.svg"],
  ["spirit_tribunal", "/game-art/v9/spirit-tribunal.svg"],
  ["boss_cat", "/game-art/v9/boss-cat.svg"],
  ["boss_teacher", "/game-art/v9/boss-teacher.svg"],
  ["boss_principal", "/game-art/v9/boss-principal.svg"],
  ["boss_examiner", "/game-art/v9/boss-examiner.svg"],
  ["npc_witness", "/game-art/v9/npc-witness.svg"],
  ["npc_customs", "/game-art/v9/npc-customs.svg"],
  ["npc_seminar", "/game-art/v9/npc-seminar.svg"],
];

const BACKDROP_SVG_PRELOADS: [string, string][] = [
  ["bg_camp_campus", "/game-art/v9/bg-camp-campus.svg"],
  ["bg_battle_campus", "/game-art/v9/bg-battle-campus.svg"],
  ["bg_camp_youth", "/game-art/v9/bg-camp-youth.svg"],
  ["bg_battle_youth", "/game-art/v9/bg-battle-youth.svg"],
  ["bg_camp_global", "/game-art/v9/bg-camp-global.svg"],
  ["bg_battle_global", "/game-art/v9/bg-battle-global.svg"],
];

export function preloadPetAndSpiritTextures(scene: Phaser.Scene) {
  if (!scene.textures.exists("bg_camp")) {
    scene.load.image("bg_camp", withBasePath("/game-art/bg-camp-night.png"));
  }
  if (!scene.textures.exists("bg_battle")) {
    scene.load.image("bg_battle", withBasePath("/game-art/bg-battle-midnight.png"));
  }
  for (const [key, url] of BACKDROP_SVG_PRELOADS) {
    if (!scene.textures.exists(key)) {
      scene.load.svg(key, withBasePath(url), { width: 1280, height: 720 });
    }
  }
  if (!scene.textures.exists("pet_fox")) {
    scene.load.image("pet_fox", withBasePath("/game-art/v9/pet-fox.png"));
  }
  if (!scene.textures.exists("monster_bee")) {
    scene.load.image("monster_bee", withBasePath("/game-art/monster-hastewasp.png"));
  }
  if (!scene.textures.exists("monster_nag")) {
    scene.load.image("monster_nag", withBasePath("/game-art/monster-confusling.png"));
  }
  for (const [key, url] of PET_PNG_PRELOADS) {
    if (!scene.textures.exists(key)) {
      scene.load.image(key, withBasePath(url));
    }
  }
  for (const [key, url] of PET_SVG_PRELOADS) {
    if (!scene.textures.exists(key)) {
      scene.load.svg(key, withBasePath(url), { width: 256, height: 256 });
    }
  }
}

export function getDpr(): number {
  if (typeof window === "undefined") return 2;
  return Math.min(window.devicePixelRatio || 2, 3);
}

export function getGameFontFamily(): string {
  if (typeof window !== "undefined" && typeof document !== "undefined" && document.body) {
    const computed = window.getComputedStyle(document.body).fontFamily;
    if (computed && computed.trim().length > 0) {
      return computed;
    }
  }
  return 'Nunito, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
}

/** 为 Phaser 粒子、云雾、脚步尘土与高精头饰创建纹理 */
export function ensureGameTextures(scene: Phaser.Scene) {
  if (!scene.textures.exists("fx_glow")) {
    const tex = scene.textures.createCanvas("fx_glow", 48, 48);
    if (tex) {
      const ctx = tex.getContext();
      const grad = ctx.createRadialGradient(24, 24, 2, 24, 24, 24);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.35, "rgba(255,245,190,0.85)");
      grad.addColorStop(1, "rgba(255,245,190,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 48, 48);
      tex.refresh();
    }
  }

  if (!scene.textures.exists("fx_petal")) {
    const tex = scene.textures.createCanvas("fx_petal", 24, 24);
    if (tex) {
      const ctx = tex.getContext();
      ctx.save();
      ctx.translate(12, 12);
      ctx.rotate(-0.4);
      ctx.fillStyle = "#fbcfe8";
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f472b6";
      ctx.beginPath();
      ctx.ellipse(2, 1, 5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      tex.refresh();
    }
  }

  if (!scene.textures.exists("fx_coin")) {
    const tex = scene.textures.createCanvas("fx_coin", 32, 32);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(16, 16, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#b45309";
      ctx.stroke();
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.arc(13, 12, 4, 0, Math.PI * 2);
      ctx.fill();
      tex.refresh();
    }
  }

  if (!scene.textures.exists("fx_heart")) {
    const tex = scene.textures.createCanvas("fx_heart", 32, 32);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.moveTo(16, 27);
      ctx.bezierCurveTo(6, 20, 4, 12, 9, 8);
      ctx.bezierCurveTo(13, 5, 16, 9, 16, 11);
      ctx.bezierCurveTo(16, 9, 19, 5, 23, 8);
      ctx.bezierCurveTo(28, 12, 26, 20, 16, 27);
      ctx.fill();
      tex.refresh();
    }
  }

  if (!scene.textures.exists("fx_cloud")) {
    const tex = scene.textures.createCanvas("fx_cloud", 220, 80);
    if (tex) {
      const ctx = tex.getContext();
      const puffs: [number, number, number, number][] = [
        [68, 48, 46, 22],
        [112, 36, 54, 28],
        [156, 48, 42, 20],
        [110, 52, 68, 22],
      ];
      for (const [cx, cy, rx, ry] of puffs) {
        const g = ctx.createRadialGradient(cx, cy - ry * 0.25, 2, cx, cy, rx);
        g.addColorStop(0, "rgba(226, 232, 255, 0.32)");
        g.addColorStop(0.6, "rgba(199, 210, 254, 0.14)");
        g.addColorStop(1, "rgba(199, 210, 254, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      tex.refresh();
    }
  }

  if (!scene.textures.exists("fx_mist")) {
    const tex = scene.textures.createCanvas("fx_mist", 256, 64);
    if (tex) {
      const ctx = tex.getContext();
      const g = ctx.createRadialGradient(128, 32, 8, 128, 32, 124);
      g.addColorStop(0, "rgba(186, 230, 253, 0.22)");
      g.addColorStop(0.55, "rgba(165, 180, 252, 0.08)");
      g.addColorStop(1, "rgba(165, 180, 252, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(128, 32, 124, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      tex.refresh();
    }
  }

  if (!scene.textures.exists("fx_dust")) {
    const tex = scene.textures.createCanvas("fx_dust", 24, 24);
    if (tex) {
      const ctx = tex.getContext();
      const g = ctx.createRadialGradient(12, 12, 1, 12, 12, 11);
      g.addColorStop(0, "rgba(241, 245, 249, 0.65)");
      g.addColorStop(0.6, "rgba(203, 213, 225, 0.25)");
      g.addColorStop(1, "rgba(203, 213, 225, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 24, 24);
      tex.refresh();
    }
  }

  if (!scene.textures.exists("fx_shard")) {
    const tex = scene.textures.createCanvas("fx_shard", 40, 40);
    if (tex) {
      const ctx = tex.getContext();
      const glow = ctx.createRadialGradient(20, 20, 2, 20, 20, 19);
      glow.addColorStop(0, "rgba(254, 240, 138, 0.95)");
      glow.addColorStop(0.5, "rgba(251, 191, 36, 0.45)");
      glow.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 40, 40);

      ctx.save();
      ctx.translate(20, 20);
      ctx.fillStyle = "#fef08a";
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-2, -4, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      tex.refresh();
    }
  }

  ensurePetSpeciesTextures(scene);
  ensureHeadpieceTextures(scene);
}

/** 为星鳞萌龙与雾影星猫生成绘本水彩风格角色贴图（匹配 pet-fox.png 尺寸与画风） */
export function ensurePetSpeciesTextures(scene: Phaser.Scene) {
  if (!scene.textures.exists("pet_dragon")) {
    const tex = scene.textures.createCanvas("pet_dragon", 256, 256);
    if (tex) {
      const ctx = tex.getContext();
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      const outline = "#115e59";

      // 小翅膀
      ctx.fillStyle = "#fde047";
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(92, 134);
      ctx.quadraticCurveTo(44, 102, 54, 150);
      ctx.quadraticCurveTo(68, 162, 92, 152);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 尾巴
      const tailGrad = ctx.createLinearGradient(52, 166, 108, 200);
      tailGrad.addColorStop(0, "#10b981");
      tailGrad.addColorStop(1, "#047857");
      ctx.fillStyle = tailGrad;
      ctx.beginPath();
      ctx.moveTo(100, 186);
      ctx.quadraticCurveTo(48, 206, 56, 164);
      ctx.quadraticCurveTo(72, 178, 104, 174);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 身体
      const bodyGrad = ctx.createRadialGradient(124, 154, 12, 128, 168, 62);
      bodyGrad.addColorStop(0, "#6ee7b7");
      bodyGrad.addColorStop(0.6, "#10b981");
      bodyGrad.addColorStop(1, "#047857");
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(128, 172, 46, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 奶油色肚皮
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.ellipse(134, 178, 26, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      // 头部
      const headGrad = ctx.createRadialGradient(120, 96, 10, 128, 108, 56);
      headGrad.addColorStop(0, "#a7f3d0");
      headGrad.addColorStop(0.55, "#10b981");
      headGrad.addColorStop(1, "#065f46");
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.ellipse(128, 108, 48, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 双角
      ctx.fillStyle = "#fbbf24";
      for (const hx of [102, 152]) {
        ctx.beginPath();
        ctx.moveTo(hx - 8, 76);
        ctx.lineTo(hx + (hx < 128 ? -6 : 6), 44);
        ctx.lineTo(hx + 8, 76);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // 眼睛
      for (const ex of [112, 146]) {
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.ellipse(ex, 106, 7.5, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ex - 2, 102, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // 腮红与微笑
      ctx.fillStyle = "rgba(251, 113, 133, 0.55)";
      ctx.beginPath();
      ctx.ellipse(98, 118, 7, 4, 0, 0, Math.PI * 2);
      ctx.ellipse(160, 118, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(130, 118, 10, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      // 手持星杖
      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(166, 178);
      ctx.lineTo(192, 116);
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(194, 112, 11, 0, Math.PI * 2);
      ctx.fill();

      tex.refresh();
    }
  }

  if (!scene.textures.exists("pet_cat")) {
    const tex = scene.textures.createCanvas("pet_cat", 256, 256);
    if (tex) {
      const ctx = tex.getContext();
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      const outline = "#312e81";

      // 星夜长尾
      ctx.strokeStyle = outline;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(92, 190);
      ctx.bezierCurveTo(46, 198, 42, 138, 72, 132);
      ctx.stroke();
      ctx.strokeStyle = "#818cf8";
      ctx.lineWidth = 8;
      ctx.stroke();

      // 身体
      const bodyGrad = ctx.createRadialGradient(124, 156, 10, 128, 172, 56);
      bodyGrad.addColorStop(0, "#c7d2fe");
      bodyGrad.addColorStop(0.6, "#6366f1");
      bodyGrad.addColorStop(1, "#3730a3");
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(128, 174, 42, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 胸口白毛
      ctx.fillStyle = "#eef2ff";
      ctx.beginPath();
      ctx.ellipse(132, 170, 22, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // 尖猫耳
      for (const [bx, tx] of [
        [92, 82],
        [164, 174],
      ]) {
        ctx.fillStyle = "#6366f1";
        ctx.beginPath();
        ctx.moveTo(bx - 14, 92);
        ctx.lineTo(tx, 46);
        ctx.lineTo(bx + 16, 82);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#f9a8d4";
        ctx.beginPath();
        ctx.moveTo(bx - 7, 84);
        ctx.lineTo(tx + (bx < 128 ? 3 : -3), 56);
        ctx.lineTo(bx + 9, 80);
        ctx.closePath();
        ctx.fill();
      }

      // 头部
      const headGrad = ctx.createRadialGradient(120, 98, 10, 128, 110, 52);
      headGrad.addColorStop(0, "#e0e7ff");
      headGrad.addColorStop(0.55, "#818cf8");
      headGrad.addColorStop(1, "#4338ca");
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.ellipse(128, 110, 46, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 额头新月印记
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(128, 86, 6, 0, Math.PI * 2);
      ctx.fill();

      // 猫眼
      for (const ex of [110, 146]) {
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.ellipse(ex, 110, 8, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1e1b4b";
        ctx.beginPath();
        ctx.ellipse(ex, 110, 4, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ex - 2, 106, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // 小猫嘴与胡须
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(124, 122, 5, 0, Math.PI);
      ctx.arc(134, 122, 5, 0, Math.PI);
      ctx.stroke();

      // 手持星杖
      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(164, 178);
      ctx.lineTo(192, 116);
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(194, 112, 11, 0, Math.PI * 2);
      ctx.fill();

      tex.refresh();
    }
  }
}

/** 绘本水彩风格 128x128 立体渐变头饰贴图，匹配 pet-fox.png 画风 */
export function ensureHeadpieceTextures(scene: Phaser.Scene) {
  const outline = "#4a2511";

  // 1. 旅人草帽
  if (!scene.textures.exists("hat_head_straw_hat")) {
    const tex = scene.textures.createCanvas("hat_head_straw_hat", 128, 128);
    if (tex) {
      const ctx = tex.getContext();
      ctx.lineJoin = "round";
      ctx.lineCap = "round";

      // 帽檐内阴影
      ctx.fillStyle = "rgba(74, 37, 17, 0.28)";
      ctx.beginPath();
      ctx.ellipse(64, 86, 52, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // 帽檐渐变
      const brimGrad = ctx.createLinearGradient(12, 68, 116, 94);
      brimGrad.addColorStop(0, "#fef08a");
      brimGrad.addColorStop(0.55, "#facc15");
      brimGrad.addColorStop(1, "#ca8a04");
      ctx.fillStyle = brimGrad;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(64, 80, 52, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 帽顶主体
      const crownGrad = ctx.createLinearGradient(36, 36, 92, 76);
      crownGrad.addColorStop(0, "#fef9c3");
      crownGrad.addColorStop(0.5, "#facc15");
      crownGrad.addColorStop(1, "#d97706");
      ctx.fillStyle = crownGrad;
      ctx.beginPath();
      ctx.moveTo(33, 76);
      ctx.quadraticCurveTo(35, 38, 64, 38);
      ctx.quadraticCurveTo(93, 38, 95, 76);
      ctx.quadraticCurveTo(64, 84, 33, 76);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 编织纹理细线
      ctx.strokeStyle = "rgba(146, 64, 14, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(64, 58, 22, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();

      // 红丝带 + 高光
      const ribGrad = ctx.createLinearGradient(34, 64, 94, 74);
      ribGrad.addColorStop(0, "#fb7185");
      ribGrad.addColorStop(0.5, "#ef4444");
      ribGrad.addColorStop(1, "#b91c1c");
      ctx.fillStyle = ribGrad;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(34, 66);
      ctx.quadraticCurveTo(64, 73, 94, 66);
      ctx.lineTo(95, 74);
      ctx.quadraticCurveTo(64, 81, 33, 74);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 丝带高光点
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.beginPath();
      ctx.ellipse(50, 48, 8, 3, -0.35, 0, Math.PI * 2);
      ctx.fill();

      tex.refresh();
    }
  }

  // 2. 画家贝雷帽
  if (!scene.textures.exists("hat_head_beret")) {
    const tex = scene.textures.createCanvas("hat_head_beret", 128, 128);
    if (tex) {
      const ctx = tex.getContext();
      ctx.lineJoin = "round";
      const g = ctx.createRadialGradient(50, 56, 6, 64, 72, 48);
      g.addColorStop(0, "#818cf8");
      g.addColorStop(0.5, "#4338ca");
      g.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = g;
      ctx.strokeStyle = "#312e81";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(24, 78);
      ctx.bezierCurveTo(18, 46, 52, 36, 78, 44);
      ctx.bezierCurveTo(108, 52, 110, 74, 92, 82);
      ctx.quadraticCurveTo(64, 90, 24, 78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 小帽蒂
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(64, 42);
      ctx.quadraticCurveTo(68, 32, 74, 34);
      ctx.stroke();

      // 金色星徽
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(82, 66, 5.5, 0, Math.PI * 2);
      ctx.fill();
      tex.refresh();
    }
  }

  // 3. 星夜巫师帽
  if (!scene.textures.exists("hat_head_wizard")) {
    const tex = scene.textures.createCanvas("hat_head_wizard", 128, 128);
    if (tex) {
      const ctx = tex.getContext();
      ctx.lineJoin = "round";
      const brim = ctx.createLinearGradient(14, 74, 114, 94);
      brim.addColorStop(0, "#8b5cf6");
      brim.addColorStop(0.6, "#5b21b6");
      brim.addColorStop(1, "#2e1065");
      ctx.fillStyle = brim;
      ctx.strokeStyle = "#3b0764";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(64, 84, 52, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const cone = ctx.createLinearGradient(36, 18, 92, 80);
      cone.addColorStop(0, "#a78bfa");
      cone.addColorStop(0.5, "#6d28d9");
      cone.addColorStop(1, "#3b0764");
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(32, 82);
      ctx.quadraticCurveTo(50, 42, 74, 16);
      ctx.quadraticCurveTo(78, 42, 94, 82);
      ctx.quadraticCurveTo(64, 90, 32, 82);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 金带与星辰
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(35, 74);
      ctx.quadraticCurveTo(64, 81, 91, 74);
      ctx.lineTo(93, 81);
      ctx.quadraticCurveTo(64, 88, 33, 81);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(62, 52, 4, 0, Math.PI * 2);
      ctx.arc(54, 62, 2.5, 0, Math.PI * 2);
      ctx.fill();
      tex.refresh();
    }
  }

  // 4. 蓬松兔耳发箍
  if (!scene.textures.exists("hat_head_bunny")) {
    const tex = scene.textures.createCanvas("hat_head_bunny", 128, 128);
    if (tex) {
      const ctx = tex.getContext();
      const ears = [
        { x: 44, rot: -0.18 },
        { x: 84, rot: 0.18 },
      ];
      for (const ear of ears) {
        ctx.save();
        ctx.translate(ear.x, 58);
        ctx.rotate(ear.rot);
        ctx.fillStyle = "#fff1f2";
        ctx.strokeStyle = "#ec4899";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, 11, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fda4af";
        ctx.beginPath();
        ctx.ellipse(0, 2, 5.5, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // 粉嫩发箍弧线
      ctx.strokeStyle = "#f472b6";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(64, 92, 34, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      tex.refresh();
    }
  }

  // 5. 翡翠星辰王冠
  if (!scene.textures.exists("hat_head_crown")) {
    const tex = scene.textures.createCanvas("hat_head_crown", 128, 128);
    if (tex) {
      const ctx = tex.getContext();
      ctx.lineJoin = "round";
      const g = ctx.createLinearGradient(28, 34, 98, 86);
      g.addColorStop(0, "#fef08a");
      g.addColorStop(0.5, "#fbbf24");
      g.addColorStop(1, "#b45309");
      ctx.fillStyle = g;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(30, 84);
      ctx.lineTo(24, 46);
      ctx.lineTo(46, 64);
      ctx.lineTo(64, 34);
      ctx.lineTo(82, 64);
      ctx.lineTo(104, 46);
      ctx.lineTo(98, 84);
      ctx.quadraticCurveTo(64, 92, 30, 84);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 中央宝石与高光
      const gem = ctx.createRadialGradient(62, 64, 1, 64, 66, 9);
      gem.addColorStop(0, "#e0f2fe");
      gem.addColorStop(0.5, "#38bdf8");
      gem.addColorStop(1, "#0369a1");
      ctx.fillStyle = gem;
      ctx.beginPath();
      ctx.arc(64, 66, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      tex.refresh();
    }
  }
}

/** 高清 DPR 卡通对话气泡（自动弹出、上浮并销毁，绝不模糊） */
export function spawnComicBubble(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  opts: {
    borderColor?: number;
    fillColor?: number;
    textColor?: string;
    duration?: number;
    depth?: number;
    scrollFactor?: number;
  } = {},
) {
  if (!text) return;
  const {
    borderColor = 0xfbbf24,
    fillColor = 0xffffff,
    textColor = "#1e1b4b",
    duration = 1450,
    depth = 35,
    scrollFactor = 1,
  } = opts;

  const label = scene.add
    .text(0, 0, text, {
      fontFamily: getGameFontFamily(),
      fontSize: "13px",
      fontStyle: "bold",
      color: textColor,
      align: "center",
      padding: { left: 8, right: 8, top: 4, bottom: 4 },
      wordWrap: { width: 150 },
      resolution: getDpr(),
    })
    .setOrigin(0.5);

  const bounds = label.getBounds();
  const bw = Math.max(76, Math.ceil(Math.max(label.displayWidth, bounds.width)) + 20);
  const bh = Math.max(32, Math.ceil(Math.max(label.displayHeight, bounds.height)) + 12);

  let rectSet = activeBubbleRects.get(scene);
  if (!rectSet) {
    rectSet = new Set<BubbleRect>();
    activeBubbleRects.set(scene, rectSet);
  }
  const pos = clampBubblePosition({
    x,
    y,
    width: bw,
    height: bh,
    viewWidth: scene.scale.width || 420,
    viewHeight: scene.scale.height || 720,
    scrollX: scrollFactor === 0 ? 0 : scene.cameras.main.scrollX,
    existingRects: Array.from(rectSet),
  });

  const rect: BubbleRect = { x: pos.x, y: pos.y, width: bw, height: bh };
  rectSet.add(rect);

  const container = scene.add.container(pos.x, pos.y);
  container.setDepth(depth);
  container.setScrollFactor(scrollFactor);
  container.once("destroy", () => {
    rectSet?.delete(rect);
  });

  const bg = scene.add.graphics();
  bg.fillStyle(fillColor, 0.96);
  bg.lineStyle(2.5, borderColor, 1);
  bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 13);
  bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 13);

  // 小尾巴尖朝向原始触发点
  const tx = pos.tailOffsetX;
  bg.fillStyle(fillColor, 0.96);
  bg.fillTriangle(tx - 6, bh / 2 - 2, tx + 6, bh / 2 - 2, tx, bh / 2 + 8);
  bg.lineStyle(2, borderColor, 1);
  bg.lineBetween(tx - 6, bh / 2, tx, bh / 2 + 8);
  bg.lineBetween(tx + 6, bh / 2, tx, bh / 2 + 8);

  container.add([bg, label]);
  container.setScale(0.4);
  container.setAlpha(0);

  scene.tweens.add({
    targets: container,
    scale: 1,
    alpha: 1,
    y: pos.y - 10,
    duration: 180,
    ease: "Back.easeOut",
  });

  scene.time.delayedCall(Math.max(350, duration - 280), () => {
    if (!container.scene) return;
    scene.tweens.add({
      targets: container,
      alpha: 0,
      y: container.y - 16,
      duration: 260,
      ease: "Quad.easeIn",
      onComplete: () => container.destroy(),
    });
  });
}

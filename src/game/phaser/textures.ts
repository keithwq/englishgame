import * as Phaser from "phaser";

export function getDpr(): number {
  if (typeof window === "undefined") return 2;
  return Math.min(window.devicePixelRatio || 2, 3);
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

  ensureHeadpieceTextures(scene);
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

  const container = scene.add.container(x, y);
  container.setDepth(depth);
  container.setScrollFactor(scrollFactor);

  const label = scene.add
    .text(0, 0, text, {
      fontFamily: "system-ui, -apple-system, sans-serif",
      fontSize: "13px",
      fontStyle: "bold",
      color: textColor,
      align: "center",
      wordWrap: { width: 150 },
      resolution: getDpr(),
    })
    .setOrigin(0.5);

  const bounds = label.getBounds();
  const bw = Math.max(70, Math.ceil(bounds.width) + 22);
  const bh = Math.max(30, Math.ceil(bounds.height) + 14);

  const bg = scene.add.graphics();
  bg.fillStyle(fillColor, 0.96);
  bg.lineStyle(2.5, borderColor, 1);
  bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 13);
  bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 13);

  // 小尾巴尖朝下
  bg.fillStyle(fillColor, 0.96);
  bg.fillTriangle(-6, bh / 2 - 2, 6, bh / 2 - 2, 0, bh / 2 + 8);
  bg.lineStyle(2, borderColor, 1);
  bg.lineBetween(-6, bh / 2, 0, bh / 2 + 8);
  bg.lineBetween(6, bh / 2, 0, bh / 2 + 8);

  container.add([bg, label]);
  container.setScale(0.4);
  container.setAlpha(0);

  scene.tweens.add({
    targets: container,
    scale: 1,
    alpha: 1,
    y: y - 10,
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

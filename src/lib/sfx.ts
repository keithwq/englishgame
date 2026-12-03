// 宠物技能音效：用 WebAudio 合成，无需音频资源文件。
// 仅在浏览器事件（点击）后调用，避免自动播放限制。

type Note = { f: number; to?: number; t: number; d: number; type?: OscillatorType; g?: number };

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

function play(notes: Note[]) {
  const ac = getCtx();
  if (!ac) return;
  const now = ac.currentTime;
  for (const n of notes) {
    const start = now + n.t;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = n.type ?? "sine";
      osc.frequency.setValueAtTime(n.f, start);
      if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, start + n.d);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(n.g ?? 0.12, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + n.d);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(start);
      osc.stop(start + n.d + 0.02);
    } catch {
      /* 单个音符失败不影响其它 */
    }
  }
}

export const sfx = {
  /** 首次用户手势时解锁音频上下文 */
  unlock() {
    getCtx();
  },
  /** 守护护盾：低沉撞击 + 高频闪光 */
  shield() {
    play([
      { f: 240, to: 110, t: 0, d: 0.2, type: "square", g: 0.08 },
      { f: 880, t: 0.06, d: 0.12, type: "triangle", g: 0.06 },
      { f: 1320, t: 0.12, d: 0.16, type: "triangle", g: 0.06 },
      { f: 1760, t: 0.18, d: 0.2, type: "sine", g: 0.05 },
    ]);
  },
  /** 灵光提示：双音清脆提示 */
  hint() {
    play([
      { f: 1046, t: 0, d: 0.1, type: "triangle", g: 0.08 },
      { f: 1568, t: 0.09, d: 0.18, type: "triangle", g: 0.08 },
    ]);
  },
  /** 额外生命：温柔上扬音 */
  heart() {
    play([
      { f: 523, to: 784, t: 0, d: 0.2, type: "sine", g: 0.07 },
      { f: 1046, t: 0.16, d: 0.22, type: "sine", g: 0.05 },
    ]);
  },
  /** BOSS 受击：短促打击音 */
  hit() {
    play([
      { f: 180, to: 80, t: 0, d: 0.12, type: "sawtooth", g: 0.09 },
      { f: 660, to: 330, t: 0.02, d: 0.1, type: "square", g: 0.05 },
    ]);
  },
  /** 拼错受击：低沉下坠 */
  damage() {
    play([
      { f: 320, to: 90, t: 0, d: 0.26, type: "sawtooth", g: 0.09 },
      { f: 150, to: 70, t: 0.08, d: 0.24, type: "square", g: 0.06 },
    ]);
  },
  /** BOSS 被击败：下行后上扬的胜利音 */
  bossDown() {
    play([
      { f: 440, to: 220, t: 0, d: 0.22, type: "sawtooth", g: 0.07 },
      { f: 523, t: 0.24, d: 0.14, type: "triangle", g: 0.08 },
      { f: 659, t: 0.38, d: 0.14, type: "triangle", g: 0.08 },
      { f: 784, t: 0.52, d: 0.24, type: "triangle", g: 0.09 },
      { f: 1046, t: 0.66, d: 0.35, type: "sine", g: 0.07 },
    ]);
  },
};

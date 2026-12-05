// 代码合成的游戏音效（Web Audio），无需任何音频素材。
// 必须在一次用户手势之后才会真正发声，浏览器限制。

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;

if (typeof window !== "undefined") {
  try {
    muted = window.localStorage.getItem("sfx.muted") === "1";
  } catch {
    /* ignore */
  }
}

export function isSfxMuted(): boolean {
  return muted;
}

export function setSfxMuted(value: boolean) {
  muted = value;
  try {
    window.localStorage.setItem("sfx.muted", value ? "1" : "0");
  } catch {
    /* ignore */
  }
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

type ToneOpts = {
  type?: OscillatorType;
  from: number;
  to?: number;
  dur: number;
  peak?: number;
  at?: number;
};

function tone({ type = "sine", from, to, dur, peak = 0.12, at = 0 }: ToneOpts) {
  const ac = audio();
  if (!ac || !master) return;
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(1, from), t0);
  if (to && to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

type NoiseOpts = {
  dur: number;
  peak?: number;
  at?: number;
  filter?: BiquadFilterType;
  freq?: number;
  freqTo?: number;
  q?: number;
};

function noise({ dur, peak = 0.1, at = 0, filter = "lowpass", freq = 1200, freqTo, q = 0.8 }: NoiseOpts) {
  const ac = audio();
  if (!ac || !master) return;
  const t0 = ac.currentTime + at;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const bq = ac.createBiquadFilter();
  bq.type = filter;
  bq.frequency.setValueAtTime(freq, t0);
  if (freqTo) bq.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + dur);
  bq.Q.value = q;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(bq).connect(gain).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

const SOUNDS = {
  pop: () => {
    tone({ type: "sine", from: 520, to: 780, dur: 0.07, peak: 0.1 });
  },
  zap: () => {
    tone({ type: "square", from: 980, to: 1560, dur: 0.06, peak: 0.05 });
    noise({ dur: 0.04, peak: 0.04, filter: "highpass", freq: 3200 });
  },
  buzz: () => {
    tone({ type: "square", from: 150, to: 110, dur: 0.12, peak: 0.06 });
  },
  cast: () => {
    tone({ type: "sawtooth", from: 170, to: 760, dur: 0.22, peak: 0.05 });
    noise({ dur: 0.2, peak: 0.05, filter: "bandpass", freq: 900, freqTo: 2400, q: 1.2 });
  },
  hit: () => {
    noise({ dur: 0.12, peak: 0.16, filter: "lowpass", freq: 900, freqTo: 300 });
    tone({ type: "sine", from: 170, to: 55, dur: 0.13, peak: 0.22 });
  },
  crit: () => {
    noise({ dur: 0.16, peak: 0.18, filter: "lowpass", freq: 1100, freqTo: 260 });
    tone({ type: "sine", from: 190, to: 50, dur: 0.16, peak: 0.26 });
    tone({ type: "triangle", from: 1240, to: 1600, dur: 0.1, peak: 0.08, at: 0.18 });
  },
  coin: () => {
    tone({ type: "square", from: 1318, dur: 0.06, peak: 0.06 });
    tone({ type: "square", from: 1760, dur: 0.09, peak: 0.06, at: 0.07 });
  },
  hurt: () => {
    tone({ type: "square", from: 220, to: 70, dur: 0.3, peak: 0.12 });
    noise({ dur: 0.2, peak: 0.12, filter: "lowpass", freq: 500, freqTo: 150 });
  },
  shield: () => {
    tone({ type: "sine", from: 320, to: 920, dur: 0.16, peak: 0.09 });
    tone({ type: "sine", from: 640, to: 1280, dur: 0.2, peak: 0.07, at: 0.05 });
  },
  fog: () => {
    noise({ dur: 0.5, peak: 0.09, filter: "lowpass", freq: 1000, freqTo: 240 });
  },
  combo: () => {
    tone({ type: "triangle", from: 523, dur: 0.1, peak: 0.08 });
    tone({ type: "triangle", from: 659, dur: 0.1, peak: 0.08, at: 0.07 });
    tone({ type: "triangle", from: 784, dur: 0.14, peak: 0.09, at: 0.14 });
  },
  hint: () => {
    tone({ type: "sine", from: 1046, dur: 0.06, peak: 0.06 });
    tone({ type: "sine", from: 1318, dur: 0.06, peak: 0.06, at: 0.06 });
    tone({ type: "sine", from: 1568, dur: 0.09, peak: 0.06, at: 0.12 });
  },
  slow: () => {
    tone({ type: "sine", from: 520, to: 210, dur: 0.5, peak: 0.08 });
  },
  card: () => {
    noise({ dur: 0.05, peak: 0.05, filter: "highpass", freq: 2200 });
    tone({ type: "sine", from: 600, to: 840, dur: 0.06, peak: 0.06 });
  },
  tick: () => {
    tone({ type: "sine", from: 860, dur: 0.03, peak: 0.035 });
  },
  victory: () => {
    tone({ type: "triangle", from: 523, dur: 0.12, peak: 0.09 });
    tone({ type: "triangle", from: 659, dur: 0.12, peak: 0.09, at: 0.12 });
    tone({ type: "triangle", from: 784, dur: 0.12, peak: 0.09, at: 0.24 });
    tone({ type: "triangle", from: 1046, dur: 0.24, peak: 0.1, at: 0.36 });
    tone({ type: "sine", from: 523, dur: 0.4, peak: 0.05, at: 0.5 });
    tone({ type: "sine", from: 659, dur: 0.4, peak: 0.05, at: 0.5 });
  },
  defeat: () => {
    tone({ type: "sawtooth", from: 392, to: 330, dur: 0.22, peak: 0.06 });
    tone({ type: "sawtooth", from: 330, to: 262, dur: 0.24, peak: 0.06, at: 0.22 });
    tone({ type: "sine", from: 131, to: 98, dur: 0.5, peak: 0.08, at: 0.4 });
  },
  // 角色专属性格音效（狐狸、护蜜小嗡、絮叨怪）
  foxCast: () => {
    tone({ type: "triangle", from: 580, to: 1180, dur: 0.14, peak: 0.12 });
    tone({ type: "sine", from: 1320, dur: 0.08, peak: 0.08, at: 0.07 });
    tone({ type: "sine", from: 1760, dur: 0.1, peak: 0.07, at: 0.13 });
    noise({ dur: 0.15, peak: 0.05, filter: "bandpass", freq: 1100, freqTo: 2600, q: 1.4 });
  },
  foxHurt: () => {
    tone({ type: "triangle", from: 740, to: 330, dur: 0.14, peak: 0.14 });
    tone({ type: "sine", from: 330, to: 460, dur: 0.12, peak: 0.1, at: 0.11 });
    noise({ dur: 0.12, peak: 0.08, filter: "lowpass", freq: 600, freqTo: 180 });
  },
  foxHappy: () => {
    tone({ type: "triangle", from: 660, to: 920, dur: 0.09, peak: 0.11 });
    tone({ type: "triangle", from: 780, to: 1220, dur: 0.12, peak: 0.11, at: 0.1 });
    tone({ type: "sine", from: 1568, dur: 0.14, peak: 0.06, at: 0.18 });
  },
  foxStep: () => {
    tone({ type: "sine", from: 180, to: 90, dur: 0.045, peak: 0.04 });
  },
  beeBuzz: () => {
    tone({ type: "sawtooth", from: 165, to: 185, dur: 0.07, peak: 0.045 });
    tone({ type: "sawtooth", from: 185, to: 155, dur: 0.07, peak: 0.05, at: 0.07 });
    tone({ type: "sawtooth", from: 155, to: 175, dur: 0.08, peak: 0.045, at: 0.14 });
  },
  beeHit: () => {
    tone({ type: "sine", from: 420, to: 880, dur: 0.1, peak: 0.12 });
    tone({ type: "sine", from: 880, to: 640, dur: 0.1, peak: 0.09, at: 0.09 });
    tone({ type: "triangle", from: 1046, dur: 0.16, peak: 0.08, at: 0.12 });
  },
  beeAnnoyed: () => {
    tone({ type: "sawtooth", from: 195, to: 135, dur: 0.09, peak: 0.055 });
    tone({ type: "sawtooth", from: 195, to: 130, dur: 0.1, peak: 0.055, at: 0.11 });
  },
  beeHappy: () => {
    tone({ type: "triangle", from: 784, dur: 0.09, peak: 0.09 });
    tone({ type: "triangle", from: 988, dur: 0.09, peak: 0.09, at: 0.08 });
    tone({ type: "triangle", from: 1175, dur: 0.16, peak: 0.1, at: 0.16 });
  },
  nagLaunch: () => {
    tone({ type: "square", from: 240, to: 300, dur: 0.05, peak: 0.05 });
    tone({ type: "square", from: 330, to: 260, dur: 0.05, peak: 0.05, at: 0.06 });
    tone({ type: "square", from: 210, to: 280, dur: 0.06, peak: 0.05, at: 0.12 });
  },
  nagHit: () => {
    tone({ type: "triangle", from: 175, to: 460, dur: 0.12, peak: 0.15 });
    tone({ type: "triangle", from: 460, to: 125, dur: 0.18, peak: 0.13, at: 0.11 });
    noise({ dur: 0.1, peak: 0.09, filter: "lowpass", freq: 700, freqTo: 220 });
  },
  nagDefeat: () => {
    tone({ type: "sawtooth", from: 760, to: 130, dur: 0.48, peak: 0.07 });
    noise({ dur: 0.25, peak: 0.09, at: 0.2, filter: "lowpass", freq: 900, freqTo: 180 });
  },
  gameStart: () => {
    tone({ type: "triangle", from: 262, dur: 0.22, peak: 0.09, at: 0 });
    tone({ type: "triangle", from: 392, dur: 0.22, peak: 0.09, at: 0.09 });
    tone({ type: "triangle", from: 523, dur: 0.25, peak: 0.1, at: 0.18 });
    tone({ type: "triangle", from: 659, dur: 0.28, peak: 0.1, at: 0.27 });
    tone({ type: "sine", from: 784, dur: 0.55, peak: 0.11, at: 0.36 });
    tone({ type: "sine", from: 523, dur: 0.55, peak: 0.06, at: 0.36 });
  },
} satisfies Record<string, () => void>;

export type SfxName = keyof typeof SOUNDS;

export function playSfx(name: SfxName) {
  if (muted) return;
  try {
    SOUNDS[name]();
  } catch {
    /* 静默失败，不影响游戏 */
  }
}

// 兼容旧接口（WordSession 等页面使用）：宠物技能音效
export const sfx = {
  unlock() {
    audio();
  },
  shield() {
    if (muted) return;
    tone({ type: "square", from: 240, to: 110, dur: 0.2, peak: 0.08 });
    tone({ type: "triangle", from: 880, dur: 0.12, peak: 0.06, at: 0.06 });
    tone({ type: "triangle", from: 1320, dur: 0.16, peak: 0.06, at: 0.12 });
    tone({ type: "sine", from: 1760, dur: 0.2, peak: 0.05, at: 0.18 });
  },
  hint() {
    if (muted) return;
    tone({ type: "triangle", from: 1046, dur: 0.1, peak: 0.08 });
    tone({ type: "triangle", from: 1568, dur: 0.18, peak: 0.08, at: 0.09 });
  },
  heart() {
    if (muted) return;
    tone({ type: "sine", from: 523, to: 784, dur: 0.2, peak: 0.07 });
    tone({ type: "sine", from: 1046, dur: 0.22, peak: 0.05, at: 0.16 });
  },
  hit() {
    if (muted) return;
    tone({ type: "sawtooth", from: 180, to: 80, dur: 0.12, peak: 0.09 });
    tone({ type: "square", from: 660, to: 330, dur: 0.1, peak: 0.05, at: 0.02 });
  },
  damage() {
    if (muted) return;
    tone({ type: "sawtooth", from: 320, to: 90, dur: 0.26, peak: 0.09 });
    tone({ type: "square", from: 150, to: 70, dur: 0.24, peak: 0.06, at: 0.08 });
  },
  bossDown() {
    if (muted) return;
    tone({ type: "sawtooth", from: 440, to: 220, dur: 0.22, peak: 0.07 });
    tone({ type: "triangle", from: 523, dur: 0.14, peak: 0.08, at: 0.24 });
    tone({ type: "triangle", from: 659, dur: 0.14, peak: 0.08, at: 0.38 });
    tone({ type: "triangle", from: 784, dur: 0.24, peak: 0.09, at: 0.52 });
    tone({ type: "sine", from: 1046, dur: 0.35, peak: 0.07, at: 0.66 });
  },
};
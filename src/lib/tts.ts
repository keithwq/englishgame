import { withBasePath } from "./basePath";
import { VOICE_MANIFEST } from "./voiceManifest";

export type VoiceSpeakerKey = "fox" | "bee" | "nag" | "narrator" | "en";

let activeAudio: HTMLAudioElement | null = null;
let playbackSeq = 0;
const prefetchedUrls = new Set<string>();

export function getVoiceAudioUrl(speaker: VoiceSpeakerKey, text: string): string {
  const clean = text.trim();
  const staticUrl = VOICE_MANIFEST[`${speaker}:${clean}`];
  if (staticUrl) return withBasePath(staticUrl);
  return withBasePath(
    `/api/tts?speaker=${encodeURIComponent(speaker)}&text=${encodeURIComponent(clean)}`,
  );
}

export function prefetchVoice(speaker: VoiceSpeakerKey, text: string) {
  if (typeof window === "undefined") return;
  const clean = text.trim();
  if (!clean) return;
  const url = getVoiceAudioUrl(speaker, clean);
  if (url.includes("/audio/voices/") || prefetchedUrls.has(url)) return;
  prefetchedUrls.add(url);
  void fetch(url).catch(() => {
    prefetchedUrls.delete(url);
  });
}

export function stopSpeaking() {
  playbackSeq += 1;
  if (activeAudio) {
    try {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      /* ignore */
    }
    activeAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  }
}

export function speakWithBrowserFallback(
  text: string,
  lang = "en-US",
  opts: { pitch?: number; rate?: number; onDone?: () => void } = {},
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    opts.onDone?.();
    return;
  }
  const clean = text.trim();
  if (!clean) {
    opts.onDone?.();
    return;
  }

  let settled = false;
  let timer: number | null = null;
  const finish = () => {
    if (settled) return;
    settled = true;
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
    opts.onDone?.();
  };

  try {
    const u = new SpeechSynthesisUtterance(clean);
    const voices = window.speechSynthesis.getVoices();
    const prefix = lang.toLowerCase().slice(0, 2);
    // 优先选择系统内自带的自然神经网络声线（Natural / Online / Neural）
    const preferred =
      voices.find(
        (v) =>
          v.lang.toLowerCase().startsWith(prefix) &&
          /(natural|online|neural)/i.test(v.name),
      ) ?? voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (preferred) u.voice = preferred;
    u.lang = lang;
    u.pitch = opts.pitch ?? 1.0;
    u.rate = opts.rate ?? (lang.startsWith("zh") ? 1.02 : 0.9);
    u.onend = finish;
    u.onerror = finish;
    window.speechSynthesis.speak(u);
    timer = window.setTimeout(finish, Math.max(2000, Math.min(10000, clean.length * 160)));
  } catch {
    finish();
  }
}

export function playNeuralAudio(
  url: string,
  opts: {
    interrupt?: boolean;
    onEnd?: () => void;
    onError?: () => void;
  } = {},
): () => void {
  if (typeof window === "undefined") {
    opts.onEnd?.();
    return () => {};
  }

  const { interrupt = true, onEnd, onError } = opts;
  if (interrupt) {
    stopSpeaking();
  }
  const mySeq = playbackSeq;
  let settled = false;

  const audio = new Audio(url);
  audio.preload = "auto";
  activeAudio = audio;

  const cleanup = () => {
    audio.onended = null;
    audio.onerror = null;
    if (activeAudio === audio) {
      activeAudio = null;
    }
  };

  audio.onended = () => {
    if (settled) return;
    settled = true;
    cleanup();
    if (mySeq === playbackSeq) {
      onEnd?.();
    }
  };

  audio.onerror = () => {
    if (settled) return;
    settled = true;
    cleanup();
    if (mySeq === playbackSeq) {
      onError?.();
    }
  };

  void audio.play().catch(() => {
    if (settled) return;
    settled = true;
    cleanup();
    if (mySeq === playbackSeq) {
      onError?.();
    }
  });

  return () => {
    if (settled) return;
    settled = true;
    try {
      audio.pause();
    } catch {
      /* ignore */
    }
    cleanup();
  };
}

export function speak(text: string, lang = "en-US") {
  if (typeof window === "undefined") return;
  const clean = text.trim();
  if (!clean) return;
  const speaker: VoiceSpeakerKey = lang.toLowerCase().startsWith("zh") ? "narrator" : "en";
  const url = getVoiceAudioUrl(speaker, clean);

  playNeuralAudio(url, {
    interrupt: true,
    onError: () => speakWithBrowserFallback(clean, lang),
  });
}

export type StorySpeechLine = {
  en: string;
  zh: string;
};

/**
 * 顺序播放整段故事（Edge 神经网络配音，支持「中英逐句」与「纯英文」模式），每句切换时回调高亮索引。
 */
export function speakStoryQueue(
  lines: StorySpeechLine[],
  opts: {
    mode?: "bilingual" | "en";
    startIndex?: number;
    onLineChange?: (index: number) => void;
    onEnd?: () => void;
  } = {},
): () => void {
  if (typeof window === "undefined" || lines.length === 0) {
    opts.onEnd?.();
    return () => {};
  }

  let cancelled = false;
  let timer: number | null = null;
  const mode = opts.mode ?? "bilingual";

  stopSpeaking();

  function speakSegment(speaker: VoiceSpeakerKey, text: string, lang: string, onDone: () => void) {
    if (cancelled) return;
    const url = getVoiceAudioUrl(speaker, text);
    playNeuralAudio(url, {
      interrupt: false,
      onEnd: () => {
        if (!cancelled) onDone();
      },
      onError: () => {
        if (!cancelled) {
          speakWithBrowserFallback(text, lang, { onDone });
        }
      },
    });
  }

  function playLine(idx: number) {
    if (cancelled) return;
    if (idx >= lines.length) {
      opts.onLineChange?.(-1);
      opts.onEnd?.();
      return;
    }
    const item = lines[idx];
    opts.onLineChange?.(idx);

    // 预加载下一句音频，保证播放顺畅不卡顿
    const nextItem = lines[idx + 1];
    if (nextItem) {
      prefetchVoice("en", nextItem.en);
      if (mode === "bilingual") prefetchVoice("narrator", nextItem.zh);
    }

    speakSegment("en", item.en, "en-US", () => {
      if (cancelled) return;
      if (mode === "en") {
        timer = window.setTimeout(() => playLine(idx + 1), 260);
        return;
      }
      timer = window.setTimeout(() => {
        if (cancelled) return;
        speakSegment("narrator", item.zh, "zh-CN", () => {
          if (cancelled) return;
          timer = window.setTimeout(() => playLine(idx + 1), 320);
        });
      }, 220);
    });
  }

  playLine(Math.max(0, opts.startIndex ?? 0));

  return () => {
    cancelled = true;
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
    stopSpeaking();
  };
}

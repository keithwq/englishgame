import { withBasePath } from "./basePath";
import { VOICE_MANIFEST } from "./voiceManifest";

export type VoiceSpeakerKey =
  | "fox"
  | "bee"
  | "nag"
  | "narrator"
  | "fox_en"
  | "bee_en"
  | "nag_en"
  | "narrator_en"
  | "en";

let activeAudio: HTMLAudioElement | null = null;
let playbackSeq = 0;
const prefetchedUrls = new Set<string>();

export function langForSpeaker(speaker: VoiceSpeakerKey): string {
  return speaker === "en" || speaker.endsWith("_en") ? "en-US" : "zh-CN";
}

type TtsFallback = {
  text: string;
  lang: string;
};

type PendingAutoplay = {
  url: string;
  seq: number;
  onEnd?: () => void;
  onError?: () => void;
  fallback?: TtsFallback;
};

let pendingAutoplay: PendingAutoplay | null = null;
let pendingCleanup: (() => void) | null = null;

function clearPendingAutoplay() {
  pendingAutoplay = null;
  if (pendingCleanup) {
    pendingCleanup();
    pendingCleanup = null;
  }
}

function queueAutoplayReplay(entry: PendingAutoplay) {
  if (typeof window === "undefined") return;
  clearPendingAutoplay();
  pendingAutoplay = entry;

  const trigger = () => {
    const cur = pendingAutoplay;
    clearPendingAutoplay();
    if (!cur || cur.seq !== playbackSeq) return;
    playNeuralAudio(cur.url, {
      interrupt: false,
      onEnd: cur.onEnd,
      onError: cur.onError,
      fallback: cur.fallback,
    });
  };

  window.addEventListener("pointerdown", trigger, { capture: true, once: true });
  window.addEventListener("keydown", trigger, { capture: true, once: true });

  pendingCleanup = () => {
    window.removeEventListener("pointerdown", trigger, true);
    window.removeEventListener("keydown", trigger, true);
  };
}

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
  void fetch(url)
    .then((res) => {
      if (!res.ok) prefetchedUrls.delete(url);
    })
    .catch(() => {
      prefetchedUrls.delete(url);
    });
}

export function stopSpeaking() {
  playbackSeq += 1;
  clearPendingAutoplay();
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

/** 仅当系统明确存在 Natural/Online/Neural 高自然度声线时才启用浏览器兜底，绝不退回机械老旧 SAPI 音色 */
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

  const voices = window.speechSynthesis.getVoices();
  const prefix = lang.toLowerCase().slice(0, 2);
  const neuralVoice = voices.find(
    (v) =>
      v.lang.toLowerCase().startsWith(prefix) &&
      /(natural|online|neural)/i.test(v.name),
  );
  if (!neuralVoice) {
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
    u.voice = neuralVoice;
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
    fallback?: TtsFallback;
  } = {},
): () => void {
  if (typeof window === "undefined") {
    opts.onEnd?.();
    return () => {};
  }

  const { interrupt = true, onEnd, onError, fallback } = opts;
  if (interrupt) {
    stopSpeaking();
  } else {
    clearPendingAutoplay();
  }
  const mySeq = playbackSeq;
  let cancelled = false;
  let currentEl: HTMLAudioElement | null = null;

  const handleFinalFailure = () => {
    if (cancelled || mySeq !== playbackSeq) return;
    if (fallback?.text.trim()) {
      speakWithBrowserFallback(fallback.text, fallback.lang, {
        onDone: () => {
          if (!cancelled && mySeq === playbackSeq) {
            (onError ?? onEnd)?.();
          }
        },
      });
      return;
    }
    onError?.();
  };

  const attemptPlay = (attempt: number) => {
    if (cancelled || mySeq !== playbackSeq) return;
    let settled = false;
    let audio: HTMLAudioElement;
    try {
      audio = new Audio(url);
    } catch {
      handleFinalFailure();
      return;
    }
    audio.preload = "auto";
    currentEl = audio;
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
      if (!cancelled && mySeq === playbackSeq) {
        onEnd?.();
      }
    };

    audio.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (cancelled || mySeq !== playbackSeq) return;
      if (attempt === 0 && url.includes("/api/tts")) {
        window.setTimeout(() => attemptPlay(1), 160);
        return;
      }
      handleFinalFailure();
    };

    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        void playPromise.catch((err: unknown) => {
          if (settled) return;
          settled = true;
          cleanup();
          if (cancelled || mySeq !== playbackSeq) return;
          const errName =
            err && typeof err === "object" && "name" in err
              ? String((err as { name?: unknown }).name)
              : "";
          if (errName === "AbortError") {
            return;
          }
          if (errName === "NotAllowedError") {
            queueAutoplayReplay({ url, seq: mySeq, onEnd, onError, fallback });
            return;
          }
          if (attempt === 0 && url.includes("/api/tts")) {
            window.setTimeout(() => attemptPlay(1), 160);
            return;
          }
          handleFinalFailure();
        });
      }
    } catch {
      if (!settled) {
        settled = true;
        cleanup();
        handleFinalFailure();
      }
    }
  };

  attemptPlay(0);

  return () => {
    cancelled = true;
    if (currentEl) {
      try {
        currentEl.onended = null;
        currentEl.onerror = null;
        currentEl.pause();
      } catch {
        /* ignore */
      }
      if (activeAudio === currentEl) {
        activeAudio = null;
      }
    }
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
    fallback: { text: clean, lang },
  });
}

export type VoiceSequenceSegment = {
  speaker: VoiceSpeakerKey;
  text: string;
};

/**
 * 连续顺序播报多段角色/旁白音频（自动预取下一段），返回取消函数
 */
export function playVoiceSequence(
  segments: VoiceSequenceSegment[],
  opts: {
    interrupt?: boolean;
    gapMs?: number;
    onEnd?: () => void;
  } = {},
): () => void {
  const valid = segments
    .map((s) => ({ speaker: s.speaker, text: s.text.trim() }))
    .filter((s) => s.text.length > 0);
  if (typeof window === "undefined" || valid.length === 0) {
    opts.onEnd?.();
    return () => {};
  }

  const { interrupt = true, gapMs = 180, onEnd } = opts;
  if (interrupt) {
    stopSpeaking();
  }
  const mySeq = playbackSeq;
  let cancelled = false;
  let timer: number | null = null;
  let stopCurrent: (() => void) | null = null;

  const playAt = (idx: number) => {
    if (cancelled || mySeq !== playbackSeq) return;
    if (idx >= valid.length) {
      onEnd?.();
      return;
    }
    const seg = valid[idx];
    const nextSeg = valid[idx + 1];
    if (nextSeg) {
      prefetchVoice(nextSeg.speaker, nextSeg.text);
    }
    const advance = () => {
      if (cancelled || mySeq !== playbackSeq) return;
      if (idx + 1 >= valid.length) {
        onEnd?.();
        return;
      }
      timer = window.setTimeout(() => playAt(idx + 1), gapMs);
    };
    const url = getVoiceAudioUrl(seg.speaker, seg.text);
    stopCurrent = playNeuralAudio(url, {
      interrupt: false,
      fallback: { text: seg.text, lang: langForSpeaker(seg.speaker) },
      onEnd: advance,
      onError: advance,
    });
  };

  playAt(0);

  return () => {
    cancelled = true;
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
    stopCurrent?.();
  };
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

  function speakSegment(speaker: VoiceSpeakerKey, text: string, onDone: () => void) {
    if (cancelled) return;
    const url = getVoiceAudioUrl(speaker, text);
    playNeuralAudio(url, {
      interrupt: false,
      fallback: { text, lang: langForSpeaker(speaker) },
      onEnd: () => {
        if (!cancelled) onDone();
      },
      onError: () => {
        if (!cancelled) onDone();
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

    speakSegment("en", item.en, () => {
      if (cancelled) return;
      if (mode === "en") {
        timer = window.setTimeout(() => playLine(idx + 1), 260);
        return;
      }
      timer = window.setTimeout(() => {
        if (cancelled) return;
        speakSegment("narrator", item.zh, () => {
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

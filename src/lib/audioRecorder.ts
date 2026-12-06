export type CapturedSpeechResult = {
  blob: Blob;
  filename: string;
  peakLevel: number;
};

export type VoiceCaptureHandle = {
  stop: () => Promise<CapturedSpeechResult>;
  cancel: () => void;
};

export function isMicrophoneRecordingSupported(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(
    typeof navigator !== "undefined" &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === "function" &&
      typeof MediaRecorder !== "undefined",
  );
}

export function encodeWav16kMono(samples: Float32Array, sampleRate = 16000): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

function getPreferredMimeType(): string {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return "";
  }
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4",
  ];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c)) ?? "";
}

function getFallbackExtension(mimeType: string): string {
  const m = mimeType.toLowerCase();
  if (m.includes("ogg")) return "ogg";
  if (m.includes("mp4")) return "m4a";
  return "webm";
}

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

async function convertBlobToWav16k(
  rawBlob: Blob,
  fallbackExt: string,
  observedPeak: number,
): Promise<CapturedSpeechResult> {
  const Ctor = getAudioContextCtor();
  if (!Ctor || typeof OfflineAudioContext === "undefined") {
    return {
      blob: rawBlob,
      filename: `speech.${fallbackExt}`,
      peakLevel: observedPeak,
    };
  }

  let decodeCtx: AudioContext | null = null;
  try {
    decodeCtx = new Ctor();
    const arrayBuffer = await rawBlob.arrayBuffer();
    const decoded = await decodeCtx.decodeAudioData(arrayBuffer);
    const targetFrames = Math.max(1, Math.ceil(decoded.duration * 16000));
    const offline = new OfflineAudioContext(1, targetFrames, 16000);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    const mono = rendered.getChannelData(0);

    let peak = observedPeak;
    for (let i = 0; i < mono.length; i++) {
      const absVal = Math.abs(mono[i]);
      if (absVal > peak) peak = absVal;
    }

    return {
      blob: encodeWav16kMono(mono, 16000),
      filename: "speech.wav",
      peakLevel: peak,
    };
  } catch {
    return {
      blob: rawBlob,
      filename: `speech.${fallbackExt}`,
      peakLevel: observedPeak,
    };
  } finally {
    if (decodeCtx) {
      await decodeCtx.close().catch(() => {});
    }
  }
}

export async function startVoiceCapture(options?: {
  maxDurationMs?: number;
  onLevel?: (level: number) => void;
  onAutoStop?: () => void;
}): Promise<VoiceCaptureHandle> {
  if (!isMicrophoneRecordingSupported()) {
    const err = new Error("当前浏览器不支持麦克风录音");
    err.name = "NotSupportedError";
    throw err;
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });

  const mimeType = getPreferredMimeType();
  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  const chunks: Blob[] = [];

  let peakLevel = 0;
  let rafId: number | null = null;
  let autoTimer: number | null = null;
  let audioCtx: AudioContext | null = null;
  let finished = false;
  let stopPromise: Promise<CapturedSpeechResult> | null = null;

  const releaseResources = () => {
    if (autoTimer !== null) {
      window.clearTimeout(autoTimer);
      autoTimer = null;
    }
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    for (const track of stream.getTracks()) {
      track.stop();
    }
    if (audioCtx) {
      void audioCtx.close().catch(() => {});
      audioCtx = null;
    }
  };

  try {
    const AudioCtx = getAudioContextCtor();
    if (AudioCtx) {
      audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);

      const sampleMeter = () => {
        if (finished) return;
        analyser.getByteTimeDomainData(data);
        let sumSq = 0;
        let framePeak = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          const absV = Math.abs(v);
          if (absV > framePeak) framePeak = absV;
          sumSq += v * v;
        }
        if (framePeak > peakLevel) peakLevel = framePeak;
        const rms = Math.sqrt(sumSq / data.length);
        options?.onLevel?.(Math.min(1, rms * 4.5));
        rafId = window.requestAnimationFrame(sampleMeter);
      };
      rafId = window.requestAnimationFrame(sampleMeter);
    }
  } catch {
    /* keep recording even if analyser fails */
  }

  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  const maxDurationMs = options?.maxDurationMs ?? 4500;
  autoTimer = window.setTimeout(() => {
    if (!finished) {
      options?.onAutoStop?.();
    }
  }, maxDurationMs);

  recorder.start();

  const stop = (): Promise<CapturedSpeechResult> => {
    if (stopPromise) return stopPromise;
    stopPromise = new Promise<CapturedSpeechResult>((resolve) => {
      if (finished) {
        resolve({
          blob: new Blob(chunks, { type: recorder.mimeType || "audio/webm" }),
          filename: "speech.webm",
          peakLevel,
        });
        return;
      }
      finished = true;

      const finalize = async () => {
        const finalType = recorder.mimeType || mimeType || "audio/webm";
        const rawBlob = new Blob(chunks, { type: finalType });
        releaseResources();
        const converted = await convertBlobToWav16k(
          rawBlob,
          getFallbackExtension(finalType),
          peakLevel,
        );
        resolve(converted);
      };

      if (recorder.state === "inactive") {
        void finalize();
      } else {
        recorder.onstop = () => {
          void finalize();
        };
        try {
          recorder.stop();
        } catch {
          void finalize();
        }
      }
    });
    return stopPromise;
  };

  const cancel = () => {
    if (finished) return;
    finished = true;
    recorder.onstop = null;
    if (recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        /* ignore */
      }
    }
    releaseResources();
  };

  return { stop, cancel };
}

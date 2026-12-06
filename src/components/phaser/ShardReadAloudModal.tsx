"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { buildQuietMeaningChoices, type QuietMeaningChoice } from "@/game/phaserData";
import {
  isMicrophoneRecordingSupported,
  startVoiceCapture,
  type VoiceCaptureHandle,
} from "@/lib/audioRecorder";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";

export type ShardResolveMethod = "voice" | "quiet";

type VoiceStatus = "idle" | "preparing" | "recording" | "analyzing" | "matched" | "retry";

function isMicAccessError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return (
    err.name === "NotAllowedError" ||
    err.name === "PermissionDeniedError" ||
    err.name === "NotFoundError" ||
    err.name === "DevicesNotFoundError" ||
    err.name === "NotSupportedError" ||
    err.name === "NotReadableError"
  );
}

export default function ShardReadAloudModal({
  word,
  meaning,
  onSuccess,
  onCancel,
}: {
  word: string;
  meaning: string;
  onSuccess: (method: ShardResolveMethod) => void;
  onCancel: () => void;
}) {
  const [micSupported] = useState(() => isMicrophoneRecordingSupported());
  const [mode, setMode] = useState<ShardResolveMethod>(() =>
    isMicrophoneRecordingSupported() ? "voice" : "quiet",
  );
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("idle");
  const [micLevel, setMicLevel] = useState(0);
  const [heardText, setHeardText] = useState("");
  const [notice, setNotice] = useState("");

  const quietChoices = useMemo(() => buildQuietMeaningChoices(word, meaning), [word, meaning]);
  const [wrongChoiceIds, setWrongChoiceIds] = useState<string[]>([]);
  const [quietSolved, setQuietSolved] = useState(false);

  const captureRef = useRef<VoiceCaptureHandle | null>(null);
  const successTimerRef = useRef<number | null>(null);
  const resolvedRef = useRef(false);
  const submittingRef = useRef(false);

  function cleanupCapture() {
    if (captureRef.current) {
      try {
        captureRef.current.cancel();
      } catch {
        /* ignore */
      }
      captureRef.current = null;
    }
    setMicLevel(0);
  }

  useEffect(() => {
    return () => {
      cleanupCapture();
      if (successTimerRef.current !== null) {
        window.clearTimeout(successTimerRef.current);
        successTimerRef.current = null;
      }
    };
  }, []);

  function completeSuccess(method: ShardResolveMethod, bestHeard: string) {
    if (resolvedRef.current) return;
    resolvedRef.current = true;
    cleanupCapture();
    setHeardText(bestHeard);
    if (method === "voice") {
      setVoiceStatus("matched");
    } else {
      setQuietSolved(true);
    }
    playSfx("victory");
    successTimerRef.current = window.setTimeout(() => {
      onSuccess(method);
    }, 700);
  }

  function switchToQuietMode(customNotice?: string) {
    if (resolvedRef.current) return;
    cleanupCapture();
    submittingRef.current = false;
    setVoiceStatus("idle");
    setHeardText("");
    setWrongChoiceIds([]);
    setNotice(customNotice ?? "");
    setMode("quiet");
    playSfx("pop");
    speak(word, "en-US");
  }

  function switchToVoiceMode() {
    if (resolvedRef.current || !micSupported) return;
    setNotice("");
    setHeardText("");
    setVoiceStatus("idle");
    setMode("voice");
    playSfx("pop");
  }

  async function finishAndRecognize(isManual = false) {
    if (resolvedRef.current || submittingRef.current) return;
    const handle = captureRef.current;
    if (!handle) return;
    captureRef.current = null;
    submittingRef.current = true;
    setVoiceStatus("analyzing");

    if (isManual) {
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 220);
      });
    }
    setMicLevel(0);
    if (resolvedRef.current) {
      handle.cancel();
      return;
    }

    try {
      const captured = await handle.stop();
      if (resolvedRef.current) return;

      if (captured.peakLevel < 0.005) {
        submittingRef.current = false;
        setVoiceStatus("retry");
        setHeardText("");
        setNotice("声音太轻啦，靠近麦克风再大声读一遍吧");
        return;
      }

      const formData = new FormData();
      formData.append("audio", captured.blob, captured.filename);
      formData.append("targetWord", word);

      const res = await fetch("/api/asr", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json().catch(() => null)) as
        | {
            ok: boolean;
            data?: {
              text?: string;
              matched?: boolean;
              bestHeard?: string;
              tooQuiet?: boolean;
            };
            error?: string;
          }
        | null;

      if (resolvedRef.current) return;

      if (!res.ok || !json?.ok || !json.data) {
        submittingRef.current = false;
        switchToQuietMode("离线语音服务忙碌中，已为你切换成点选「听音选意」拿星光～");
        return;
      }

      if (json.data.matched) {
        completeSuccess("voice", json.data.bestHeard || json.data.text || word);
        return;
      }

      submittingRef.current = false;
      setVoiceStatus("retry");
      if (json.data.tooQuiet) {
        setHeardText("");
        setNotice("没有听清声音，靠近麦克风再大声读一遍吧");
      } else {
        const heard = (json.data.bestHeard || json.data.text || "").trim();
        setHeardText(heard);
        setNotice(heard ? "" : "刚才没太听清楚，点上方听示范后再读一遍吧");
      }
    } catch {
      if (resolvedRef.current) return;
      submittingRef.current = false;
      switchToQuietMode("当前无法使用语音识别，已为你切换成点选「听音选意」拿星光～");
    }
  }

  async function startRecording() {
    if (resolvedRef.current || submittingRef.current) return;
    cleanupCapture();
    setHeardText("");
    setNotice("");
    setVoiceStatus("preparing");

    try {
      const handle = await startVoiceCapture({
        maxDurationMs: 4500,
        onLevel: (lvl) => setMicLevel(lvl),
        onAutoStop: () => {
          void finishAndRecognize(false);
        },
      });
      if (resolvedRef.current) {
        handle.cancel();
        return;
      }
      captureRef.current = handle;
      setVoiceStatus("recording");
    } catch (err) {
      if (resolvedRef.current) return;
      setVoiceStatus("idle");
      if (isMicAccessError(err)) {
        switchToQuietMode("未检测到麦克风权限，已为你切换成「听音选意」小游戏～");
      } else {
        switchToQuietMode("当前无法打开录音，已为你切换成「听音选意」小游戏～");
      }
    }
  }

  function handlePickQuietChoice(choice: QuietMeaningChoice) {
    if (resolvedRef.current || quietSolved) return;
    if (choice.isCorrect) {
      completeSuccess("quiet", word);
      return;
    }
    playSfx("pop");
    setWrongChoiceIds((prev) => (prev.includes(choice.id) ? prev : [...prev, choice.id]));
    setNotice("不是这个意思哦，点上方小喇叭再听一遍试试～");
    speak(word, "en-US");
  }

  const resolved = voiceStatus === "matched" || quietSolved;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-sm">
      <div className="kid-card animate-pop relative w-full max-w-sm rounded-[28px] p-5 text-center">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-[#9A7A58]">
            {mode === "voice" ? "大声跟读拿星光" : "听音选意拿星光"}
          </span>
          <button
            type="button"
            aria-label="关闭"
            disabled={resolved || voiceStatus === "analyzing"}
            onClick={() => {
              cleanupCapture();
              onCancel();
            }}
            className="grid h-8 w-8 place-items-center rounded-full bg-[#EFE4D2] text-sm font-black text-[#7A685E] hover:bg-[#E5D5BC] disabled:opacity-40"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 py-1">
          <div className="text-[36px] leading-tight font-black tracking-wide text-[#2C221E]">
            {word}
          </div>
          {mode === "voice" || resolved ? (
            <div className="mt-1 text-base font-bold text-[#7A685E]">{meaning}</div>
          ) : (
            <div className="mt-1 text-xs font-bold text-[#7A685E]">
              听发音，选出正确的图片
            </div>
          )}
          <button
            type="button"
            onClick={() => speak(word, "en-US")}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#EAF4FF] px-4 py-2 text-xs font-extrabold text-[#1E5B94] transition hover:bg-[#DCEEFF] active:scale-95"
          >
            <span>{mode === "voice" ? "🔊 听示范" : "🔊 再听一遍"}</span>
          </button>
        </div>

        {resolved ? (
          <div className="mt-4 space-y-1 rounded-2xl bg-[#EAF8F0] p-3.5 text-[#176E40]">
            <div className="text-base font-black">
              {voiceStatus === "matched"
                ? "太棒了！星光 +5"
                : "选对啦！星光 +5"}
            </div>
            {voiceStatus === "matched" && heardText && (
              <div className="text-xs font-bold text-[#2D7A50]">听到：{heardText}</div>
            )}
          </div>
        ) : mode === "voice" ? (
          <div className="mt-4 space-y-3">
            {voiceStatus === "preparing" ? (
              <div className="w-full rounded-2xl bg-[#EAF4FF] py-3.5 text-sm font-black text-[#1E5B94]">
                🎙️ 正在打开麦克风…
              </div>
            ) : voiceStatus === "recording" ? (
              <button
                type="button"
                onClick={() => void finishAndRecognize(true)}
                className="w-full rounded-2xl border-2 border-[#7EC1FA] bg-[#EAF4FF] px-4 py-3.5 text-sm font-black text-[#144775] shadow-xs active:scale-98"
              >
                <div>🎙️ 大声读 “{word}”（说完点我）</div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#D2E6FA]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#F59E0B] transition-all duration-75"
                    style={{ width: `${Math.max(14, Math.round(micLevel * 100))}%` }}
                  />
                </div>
              </button>
            ) : voiceStatus === "analyzing" ? (
              <div className="w-full animate-pulse rounded-2xl bg-[#FFF2D6] py-3.5 text-sm font-black text-[#B85D0E]">
                正在识别发音…
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void startRecording()}
                className="kid-btn-primary w-full py-3.5 text-base font-black"
              >
                {voiceStatus === "retry" ? "🎙️ 再读一遍" : "🎙️ 按一下，大声读"}
              </button>
            )}

            {voiceStatus === "retry" && (
              <div className="rounded-xl bg-[#FEECE9] px-3 py-2 text-xs font-bold text-[#C23B2B]">
                {heardText
                  ? `刚才听到「${heardText}」，再大声读一次吧`
                  : notice || "还没听清楚，靠近麦克风再试一次"}
              </div>
            )}

            <button
              type="button"
              disabled={voiceStatus === "analyzing" || voiceStatus === "preparing"}
              onClick={() => switchToQuietMode()}
              className="w-full py-1.5 text-xs font-bold text-[#7A685E] hover:text-[#2C221E] disabled:opacity-40"
            >
              不方便开口？换成听音选图 →
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {notice && (
              <p className="rounded-xl bg-[#FFF2D6] px-3 py-1.5 text-xs font-bold text-[#B85D0E]">
                {notice}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              {quietChoices.map((choice) => {
                const isWrong = wrongChoiceIds.includes(choice.id);
                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={isWrong}
                    onClick={() => handlePickQuietChoice(choice)}
                    className={`flex flex-col items-center justify-center gap-1 px-3 py-3.5 transition ${
                      isWrong
                        ? "rounded-[18px] border-2 border-[#EFE4D4] bg-[#F7F1E7] text-[#BDB0A5] opacity-60"
                        : "kid-option-btn"
                    }`}
                  >
                    <span className="text-2xl leading-none">{choice.emoji}</span>
                    <span className="text-sm font-extrabold">{choice.meaning}</span>
                  </button>
                );
              })}
            </div>

            {micSupported && (
              <button
                type="button"
                onClick={switchToVoiceMode}
                className="w-full py-1.5 text-xs font-bold text-[#1E5B94] hover:underline"
              >
                切回语音大声读
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

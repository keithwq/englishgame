"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { speak } from "@/lib/tts";

type Props = { courseId?: string };
type Prompt = { id: string; text: string; meaning: string | null };
type Score = { mock: boolean; total: number; accuracy: number; fluency: number; integrity: number; message?: string };

// 把录音 blob 重采样为 16kHz / 16bit / 单声道 PCM，返回 base64
async function toPcm16Base64(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const AC: any = window.AudioContext || (window as any).webkitAudioContext;
  const ctx = new AC();
  const decoded = await ctx.decodeAudioData(buf);
  ctx.close();
  const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * 16000), 16000);
  const src = offline.createBufferSource();
  src.buffer = decoded;
  src.connect(offline.destination);
  src.start(0);
  const rendered = await offline.startRendering();
  const ch = rendered.getChannelData(0);
  const pcm = new Int16Array(ch.length);
  for (let i = 0; i < ch.length; i++) {
    const s = Math.max(-1, Math.min(1, ch[i]));
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(pcm.buffer);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)) as any);
  }
  return btoa(bin);
}

export default function SpeakingSession({ courseId }: Props) {
  const router = useRouter();
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [idx, setIdx] = useState(0);
  const [recording, setRecording] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [score, setScore] = useState<Score | null>(null);
  const [scores, setScores] = useState<(Score | null)[]>([]);
  const [error, setError] = useState("");
  const mediaRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    fetch(`/api/words?filter=all${courseId ? `&courseId=${courseId}` : ""}`)
      .then((r) => r.json())
      .then((j) => {
        const list: Prompt[] = (j.data?.words ?? []).slice(0, 8).map((w: any) => ({ id: w.id, text: w.text, meaning: w.meaning }));
        setPrompts(list);
        setScores(new Array(list.length).fill(null));
      })
      .catch(() => setError("加载单词失败"));
  }, [courseId]);

  const cur = prompts[idx];

  async function startRec() {
    setError("");
    setScore(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mr = new MediaRecorder(stream);
      mediaRef.current = mr;
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        streamRef.current?.getTracks().forEach((t) => t.stop());
        setEvaluating(true);
        try {
          const audio = await toPcm16Base64(blob);
          const res = await fetch("/api/speaking/evaluate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: cur.text, audio, language: "en_us" }),
          });
          const j = await res.json();
          if (!res.ok || !j.ok) throw new Error(j.error || "评测失败");
          setScore(j.data);
          setScores((arr) => { const n = [...arr]; n[idx] = j.data; return n; });
        } catch (e: any) {
          setError(e.message || "评测失败");
        } finally {
          setEvaluating(false);
        }
      };
      mr.start();
      setRecording(true);
    } catch {
      setError("无法访问麦克风，请检查浏览器权限");
    }
  }

  function stopRec() {
    mediaRef.current?.stop();
    setRecording(false);
  }

  function next() {
    if (idx + 1 < prompts.length) {
      setIdx(idx + 1);
      setScore(null);
    } else {
      router.push("/dashboard");
    }
  }

  const avg = scores.filter(Boolean).length > 0
    ? Math.round(scores.reduce((a, s) => a + (s?.total ?? 0), 0) / scores.filter(Boolean).length)
    : 0;

  if (prompts.length === 0) {
    return <div className="py-20 text-center text-ink-soft">{error || "加载中…"}</div>;
  }

  return (
    <div className="animate-pop space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-extrabold text-ink">🎙️ 口语跟读</h1>
        <span className="text-sm text-ink-soft">平均分 {avg}</span>
      </div>

      <div className="rounded-3xl bg-white p-6 text-center shadow-lg ring-1 ring-black/5">
        <p className="text-xs text-ink-soft">第 {idx + 1} / {prompts.length} 个 · 听后跟读</p>
        <h2 className="mt-3 text-4xl font-black text-ink">{cur?.text}</h2>
        {cur?.meaning && <p className="mt-1 text-ink-soft">{cur.meaning}</p>}
        <button onClick={() => speak(cur?.text || "")} className="mt-3 rounded-full bg-brand-50 px-4 py-1.5 text-sm font-bold text-brand-600 active:scale-95">🔊 听示范</button>
      </div>

      <div className="rounded-3xl bg-white p-6 text-center shadow-lg ring-1 ring-black/5">
        {recording ? (
          <button onClick={stopRec} className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-red-500 text-5xl text-white shadow-lg active:scale-95">
            ⏹️
          </button>
        ) : (
          <button onClick={startRec} disabled={evaluating} className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-5xl text-white shadow-lg active:scale-95 disabled:opacity-60">
            🎤
          </button>
        )}
        <p className="mt-3 text-sm text-ink-soft">
          {recording ? "正在录音… 再次点击结束" : evaluating ? "AI 评分中…" : "点击麦克风开始朗读"}
        </p>
        {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
      </div>

      {score && (
        <div className="animate-pop rounded-3xl bg-white p-5 shadow-lg ring-1 ring-black/5">
          <div className="text-center">
            <div className="text-5xl font-black text-brand-500">{score.total}</div>
            <div className="text-xs text-ink-soft">综合得分</div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-cream/60 py-2"><div className="font-bold text-ink">{score.accuracy}</div><div className="text-[10px] text-ink-soft">准确度</div></div>
            <div className="rounded-xl bg-cream/60 py-2"><div className="font-bold text-ink">{score.fluency}</div><div className="text-[10px] text-ink-soft">流利度</div></div>
            <div className="rounded-xl bg-cream/60 py-2"><div className="font-bold text-ink">{score.integrity}</div><div className="text-[10px] text-ink-soft">完整度</div></div>
          </div>
          {score.mock && <p className="mt-2 text-center text-[11px] text-ink-soft/70">{score.message}</p>}
        </div>
      )}

      <button onClick={next} className="w-full rounded-2xl bg-brand-500 py-3.5 text-lg font-bold text-white active:scale-95">
        {idx + 1 >= prompts.length ? "完成，返回首页" : "下一个 →"}
      </button>
    </div>
  );
}

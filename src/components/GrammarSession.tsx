"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Props = { courseId?: string; size?: number; title?: string };
type Q = { id: string; prompt: string; options: string[]; answer: number; explanation?: string | null };

export default function GrammarSession({ courseId, size = 10, title }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<"loading" | "playing" | "result">("loading");
  const [questions, setQuestions] = useState<Q[]>([]);
  const [sessionId, setSessionId] = useState("");
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [summary, setSummary] = useState<any>(null);
  const [error, setError] = useState("");

  async function start() {
    setPhase("loading");
    setError("");
    setIdx(0);
    setSelected(null);
    setRevealed(false);
    setCorrectCount(0);
    setSummary(null);
    try {
      const res = await fetch("/api/session/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "grammar", courseId, size }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "加载失败");
      setSessionId(json.data.sessionId);
      setQuestions(json.data.questions);
      setPhase("playing");
    } catch (e: any) {
      setError(e.message);
      setPhase("result");
    }
  }

  useEffect(() => {
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, size]);

  const q = questions[idx];

  async function choose(i: number) {
    if (!q || revealed) return;
    setSelected(i);
    setRevealed(true);
    const correct = i === q.answer;
    if (correct) setCorrectCount((c) => c + 1);
    try {
      await fetch("/api/review/grammar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, correct }),
      });
    } catch {
      /* ignore */
    }
  }

  async function next() {
    if (idx + 1 >= questions.length) {
      setPhase("loading");
      try {
        const res = await fetch("/api/session/complete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
        setSummary((await res.json()).data);
      } catch {
        /* ignore */
      }
      setPhase("result");
      return;
    }
    setIdx(idx + 1);
    setSelected(null);
    setRevealed(false);
  }

  if (phase === "loading") {
    return (
      <div className="grid place-items-center py-24 text-ink-soft">
        <div className="animate-pulse text-5xl">✏️</div>
        <p className="mt-3">正在出题…</p>
      </div>
    );
  }

  if (phase === "result" || error) {
    const total = questions.length || 1;
    return (
      <div className="animate-pop">
        <div className="rounded-3xl bg-white p-6 text-center shadow-lg ring-1 ring-black/5">
          <div className="text-5xl">{summary?.accuracy === 100 ? "🎉" : "👍"}</div>
          <h2 className="mt-2 text-xl font-extrabold text-ink">语法练习完成！</h2>
          <div className="mt-3 flex items-end justify-center gap-1">
            <span className="text-5xl font-black text-brand-500">{summary?.accuracy ?? Math.round((correctCount / total) * 100)}</span>
            <span className="pb-1 text-ink-soft">分</span>
          </div>
          <p className="text-sm text-ink-soft">答对 {summary?.correct ?? correctCount} / {summary?.total ?? total} 题</p>
          {summary && (
            <div className="mt-3 flex justify-center gap-4 text-sm">
              <span className="font-bold text-brand-600">+{summary.xpEarned} XP</span>
              <span className="font-bold text-amber-500">+{summary.coinsEarned} 金币</span>
            </div>
          )}
        </div>
        <div className="mt-5 flex gap-3">
          <button onClick={start} className="flex-1 rounded-2xl bg-brand-500 py-3 font-bold text-white active:scale-95">再来一轮</button>
          <button onClick={() => router.push("/courses")} className="flex-1 rounded-2xl bg-white py-3 font-bold text-ink ring-1 ring-black/10 active:scale-95">返回课程</button>
        </div>
      </div>
    );
  }

  const pct = (idx / questions.length) * 100;
  return (
    <div className="animate-pop">
      {title && <h1 className="mb-2 text-lg font-extrabold text-ink">{title}</h1>}
      <div className="mb-3 flex items-center gap-2">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/10">
          <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-xs font-bold text-ink-soft">{idx + 1}/{questions.length}</span>
      </div>

      <div className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-black/5">
        <p className="text-xs text-ink-soft">选择正确的词填空</p>
        <p className="mt-3 text-xl font-bold leading-relaxed text-ink">
          {q?.prompt.split("___").map((part, i, arr) => (
            <span key={i}>
              {part}
              {i < arr.length - 1 && <span className="mx-1 inline-block min-w-[3rem] border-b-2 border-brand-400 text-center text-brand-500">{revealed ? q!.options[q!.answer] : "___"}</span>}
            </span>
          ))}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3">
        {q?.options.map((opt, i) => {
          const isAnswer = i === q.answer;
          const isSelected = i === selected;
          let cls = "bg-white text-ink ring-1 ring-black/10";
          if (revealed) {
            if (isAnswer) cls = "bg-mint-500 text-white ring-mint-600";
            else if (isSelected) cls = "bg-red-400 text-white ring-red-500 animate-shake";
            else cls = "bg-white text-ink-soft ring-1 ring-black/5 opacity-60";
          }
          return (
            <button key={i} onClick={() => choose(i)} disabled={revealed} className={`rounded-2xl px-4 py-4 text-left text-lg font-semibold shadow-sm transition active:scale-[0.98] ${cls}`}>
              <span className="mr-2 inline-block h-6 w-6 rounded-full bg-black/5 text-center text-sm leading-6">{String.fromCharCode(65 + i)}</span>
              {opt}
            </button>
          );
        })}
      </div>

      {revealed && (
        <div className="mt-4">
          {q?.explanation && (
            <div className="rounded-2xl bg-cream p-3 text-sm text-ink-soft">💡 {q.explanation}</div>
          )}
          <button onClick={next} className="mt-3 w-full rounded-2xl bg-brand-500 py-3.5 text-lg font-bold text-white active:scale-95">
            {idx + 1 >= questions.length ? "查看结果" : "下一题"}
          </button>
        </div>
      )}
    </div>
  );
}

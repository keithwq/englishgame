"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { WordQuestion } from "@/lib/question";

type Props = {
  courseId?: string;
  stageId?: string;
  size?: number;
  questionType?: "choose_meaning" | "choose_word" | "listen";
  title?: string;
};

type Result = { wordId: string; text: string; meaning: string; correct: boolean };

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 0.85;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {
    /* ignore */
  }
}

export default function WordSession({ courseId, stageId, size = 10, questionType, title }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<"loading" | "playing" | "result">("loading");
  const [questions, setQuestions] = useState<WordQuestion[]>([]);
  const [sessionId, setSessionId] = useState("");
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [error, setError] = useState("");
  const qStart = useRef<number>(Date.now());

  async function start() {
    setPhase("loading");
    setError("");
    setResults([]);
    setSummary(null);
    setIdx(0);
    setSelected(null);
    setRevealed(false);
    try {
      const body: any = { type: "word", size };
      if (courseId) body.courseId = courseId;
      if (stageId) body.stageId = stageId;
      if (questionType) body.questionType = questionType;
      const res = await fetch("/api/session/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "加载题目失败");
      setSessionId(json.data.sessionId);
      setQuestions(json.data.questions);
      setPhase("playing");
      qStart.current = Date.now();
      if (json.data.questions[0]?.type === "listen") speak(json.data.questions[0].speak || json.data.questions[0].word.text);
    } catch (e: any) {
      setError(e.message || "加载失败");
      setPhase("result");
    }
  }

  useEffect(() => {
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, stageId, size, questionType]);

  const q = questions[idx];

  async function choose(i: number) {
    if (!q || revealed || !sessionId) return;
    setSelected(i);
    setRevealed(true);
    const correct = i === q.answer;
    const elapsed = Date.now() - qStart.current;
    setResults((r) => [...r, { wordId: q.wordId, text: q.word.text, meaning: q.word.meaning, correct }]);
    try {
      await fetch("/api/review/word", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, wordId: q.wordId, correct, elapsedMs: elapsed }),
      });
    } catch {
      /* 网络抖动不阻塞答题 */
    }
  }

  async function next() {
    if (idx + 1 >= questions.length) {
      await finish();
      return;
    }
    const nextIdx = idx + 1;
    setIdx(nextIdx);
    setSelected(null);
    setRevealed(false);
    qStart.current = Date.now();
    const nq = questions[nextIdx];
    if (nq?.type === "listen") speak(nq.speak || nq.word.text);
  }

  async function finish() {
    setPhase("loading");
    try {
      const res = await fetch("/api/session/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const json = await res.json();
      setSummary(json.data);
    } catch {
      /* ignore */
    }
    setPhase("result");
  }

  // ===== 渲染 =====
  if (phase === "loading") {
    return (
      <div className="grid place-items-center py-24 text-ink-soft">
        <div className="animate-pulse text-5xl">📖</div>
        <p className="mt-3">正在出题…</p>
      </div>
    );
  }

  if (phase === "result" || error) {
    const correctCount = results.filter((r) => r.correct).length;
    const wrong = results.filter((r) => !r.correct);
    return (
      <div className="animate-pop">
        <div className="rounded-3xl bg-white p-6 text-center shadow-lg ring-1 ring-black/5">
          <div className="text-5xl">{summary?.accuracy === 100 ? "🎉" : correctCount >= results.length / 2 ? "👍" : "💪"}</div>
          <h2 className="mt-2 text-xl font-extrabold text-ink">本轮完成！</h2>
          <div className="mt-4 flex items-end justify-center gap-1">
            <span className="text-5xl font-black text-brand-500">{summary?.accuracy ?? Math.round((correctCount / Math.max(1, results.length)) * 100)}</span>
            <span className="pb-1 text-ink-soft">分</span>
          </div>
          <p className="text-sm text-ink-soft">答对 {correctCount} / {results.length} 题</p>

          {summary && (
            <div className="mt-4 grid grid-cols-3 gap-2">
              <Stat label="获得 XP" value={`+${summary.xpEarned ?? 0}`} color="text-brand-600" />
              <Stat label="金币" value={`+${summary.coinsEarned ?? 0}`} color="text-amber-500" />
              <Stat label="连击" value={`${summary.newStreak ?? 0}天`} color="text-orange-500" />
            </div>
          )}
          {summary?.leveledUp && (
            <div className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-sm font-bold text-brand-700">
              🎊 升级到 Lv.{summary.newLevel}！
            </div>
          )}
          {summary?.newBadges?.length > 0 && (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {summary.newBadges.map((b: any) => (
                <span key={b.code} className="rounded-full bg-amber-50 px-3 py-1 text-sm font-bold text-amber-700">
                  {b.icon} 解锁「{b.name}」
                </span>
              ))}
            </div>
          )}
        </div>

        {wrong.length > 0 && (
          <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <h3 className="font-bold text-ink">🟠 错题本（{wrong.length}）</h3>
            <ul className="mt-2 divide-y divide-black/5">
              {wrong.map((w) => (
                <li key={w.wordId} className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-bold text-ink">{w.text}</div>
                    <div className="text-sm text-ink-soft">{w.meaning}</div>
                  </div>
                  <button onClick={() => speak(w.text)} className="text-xl">🔊</button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5 flex gap-3">
          <button onClick={start} className="flex-1 rounded-2xl bg-brand-500 py-3 font-bold text-white shadow active:scale-95">
            再来一轮
          </button>
          <button onClick={() => router.push("/dashboard")} className="flex-1 rounded-2xl bg-white py-3 font-bold text-ink ring-1 ring-black/10 active:scale-95">
            返回首页
          </button>
        </div>
      </div>
    );
  }

  // playing
  const pct = ((idx) / questions.length) * 100;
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
        {q?.type === "listen" ? (
          <div className="text-center">
            <p className="text-sm text-ink-soft">听发音，选出你听到的单词</p>
            <button
              onClick={() => speak(q.speak || q.word.text)}
              className="mx-auto mt-4 grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-5xl text-white shadow-lg active:scale-95"
            >
              🔊
            </button>
            <p className="mt-3 text-xs text-ink-soft">点喇叭重听</p>
          </div>
        ) : q?.type === "choose_meaning" ? (
          <div className="text-center">
            <p className="text-xs text-ink-soft">看单词，选释义</p>
            <div className="mt-2 flex items-center justify-center gap-2">
              <h2 className="text-4xl font-black text-ink">{q.prompt}</h2>
              <button onClick={() => speak(q.word.text)} className="text-2xl">🔊</button>
            </div>
            {q.phonetic && <p className="mt-1 text-ink-soft">/{q.phonetic}/</p>}
          </div>
        ) : (
          <div className="text-center">
            <p className="text-xs text-ink-soft">看释义，选单词</p>
            <h2 className="mt-3 text-2xl font-bold text-ink">{q.prompt}</h2>
          </div>
        )}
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
            <button
              key={i}
              onClick={() => choose(i)}
              disabled={revealed}
              className={`rounded-2xl px-4 py-4 text-left text-lg font-semibold shadow-sm transition active:scale-[0.98] ${cls}`}
            >
              <span className="mr-2 inline-block h-6 w-6 rounded-full bg-black/5 text-center text-sm leading-6">
                {String.fromCharCode(65 + i)}
              </span>
              {opt}
            </button>
          );
        })}
      </div>

      {revealed && (
        <div className="mt-4">
          {q && (
            <div className={`rounded-2xl p-4 text-center text-sm ${selected === q.answer ? "bg-mint-50 text-mint-700" : "bg-red-50 text-red-600"}`}>
              {selected === q.answer ? "✅ 答对了！" : `❌ 正确答案：${q.options[q.answer]}`}
              {q.word.example && <p className="mt-1 text-xs opacity-80">例：{q.word.example}</p>}
            </div>
          )}
          <button
            onClick={next}
            className="mt-3 w-full rounded-2xl bg-brand-500 py-3.5 text-lg font-bold text-white shadow active:scale-95"
          >
            {idx + 1 >= questions.length ? "查看结果" : "下一题"}
          </button>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-xl bg-cream/60 py-2">
      <div className={`text-lg font-black ${color}`}>{value}</div>
      <div className="text-[11px] text-ink-soft">{label}</div>
    </div>
  );
}

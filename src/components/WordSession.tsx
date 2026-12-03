"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useRouter } from "next/navigation";
import type { WordQuestion } from "@/lib/question";
import { speak } from "@/lib/tts";
import { sfx } from "@/lib/sfx";

type Props = {
  courseId?: string;
  stageId?: string;
  size?: number;
  questionType?: "choose_meaning" | "choose_word" | "listen";
  title?: string;
};

type Result = { wordId: string; text: string; meaning: string; correct: boolean };
type StageMeta = { id: string; title: string; index: number; total: number; courseTitle: string };
type BattleMeta = {
  maxHearts: number;
  shield: number;
  hints: number;
  skills: { key: string; name: string; desc: string; icon: string }[];
  pet: { emoji: string; name: string; level: number };
};

export default function WordSession({ courseId, stageId, size = 10, questionType, title }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<"loading" | "playing" | "cleared" | "failed">("loading");
  const [questions, setQuestions] = useState<WordQuestion[]>([]);
  const [sessionId, setSessionId] = useState("");
  const [stage, setStage] = useState<StageMeta | null>(null);
  const [battle, setBattle] = useState<BattleMeta | null>(null);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [error, setError] = useState("");
  const [hearts, setHearts] = useState(3);
  const [shields, setShields] = useState(0);
  const [hints, setHints] = useState(0);
  const [eliminated, setEliminated] = useState<number | null>(null);
  const [combo, setCombo] = useState(0);
  const [comboMax, setComboMax] = useState(0);
  const [reaction, setReaction] = useState<"idle" | "happy" | "wrong" | "shield">("idle");
  const [fx, setFx] = useState<{ type: "shield" | "hint" | "heart"; id: number } | null>(null);
  const qStart = useRef<number>(Date.now());

  async function start() {
    setPhase("loading");
    setError("");
    setResults([]);
    setSummary(null);
    setIdx(0);
    setSelected(null);
    setRevealed(false);
    setCombo(0);
    setComboMax(0);
    setEliminated(null);
    setReaction("idle");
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
      setStage(json.data.stage ?? null);
      setBattle(json.data.battle ?? null);
      setHearts(json.data.battle?.maxHearts ?? 3);
      setShields(json.data.battle?.shield ?? 0);
      setHints(json.data.battle?.hints ?? 0);
      setPhase("playing");
      qStart.current = Date.now();
      if (json.data.questions[0]?.type === "listen") speak(json.data.questions[0].speak || json.data.questions[0].word.text);
      // 宠物「额外生命」技能：开战时弹出 +1 心特效
      if ((json.data.battle?.maxHearts ?? 3) > 3) {
        setTimeout(() => {
          setFx({ type: "heart", id: Date.now() });
          sfx.heart();
        }, 500);
      }
    } catch (e: any) {
      setError(e.message || "加载失败");
      setPhase("failed");
    }
  }

  useEffect(() => {
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, stageId, size, questionType]);

  // 特效自动淡出
  useEffect(() => {
    if (!fx) return;
    const t = setTimeout(() => setFx(null), 1200);
    return () => clearTimeout(t);
  }, [fx]);

  // 首次点击解锁音频（绕过浏览器自动播放限制）
  useEffect(() => {
    const unlock = () => sfx.unlock();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  const q = questions[idx];
  // 只有带 stageId 的关卡才是「战斗」（消耗生命、可失败）；其余为训练场
  const isBattle = Boolean(stageId);

  async function choose(i: number) {
    if (!q || revealed || !sessionId || i === eliminated) return;
    setSelected(i);
    setRevealed(true);
    const correct = i === q.answer;
    const elapsed = Date.now() - qStart.current;
    setResults((r) => [...r, { wordId: q.wordId, text: q.word.text, meaning: q.word.meaning, correct }]);

    if (correct) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setComboMax((m) => Math.max(m, nextCombo));
      setReaction("happy");
    } else {
      setCombo(0);
      if (!isBattle) {
        setReaction("wrong");
      } else if (shields > 0) {
        setShields((s) => s - 1);
        setReaction("shield");
        setFx({ type: "shield", id: Date.now() });
        sfx.shield();
      } else {
        setHearts((h) => Math.max(0, h - 1));
        setReaction("wrong");
      }
    }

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

  function useHint() {
    if (hints <= 0 || revealed || !q) return;
    const wrongIdx = q.options.findIndex((_, i) => i !== q.answer && i !== eliminated);
    if (wrongIdx === -1) return;
    setEliminated(wrongIdx);
    setHints((h) => h - 1);
    setReaction("happy");
    setFx({ type: "hint", id: Date.now() });
    sfx.hint();
  }

  async function next() {
    if (isBattle && hearts <= 0) {
      await finish(false);
      return;
    }
    if (idx + 1 >= questions.length) {
      await finish(true);
      return;
    }
    const nextIdx = idx + 1;
    setIdx(nextIdx);
    setSelected(null);
    setRevealed(false);
    setEliminated(null);
    setReaction("idle");
    qStart.current = Date.now();
    const nq = questions[nextIdx];
    if (nq?.type === "listen") speak(nq.speak || nq.word.text);
  }

  async function finish(cleared: boolean) {
    setPhase("loading");
    try {
      const res = await fetch("/api/battle/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          stageId,
          heartsLeft: cleared ? hearts : 0,
          heartsMax: battle?.maxHearts ?? 3,
          mistakes: results.filter((r) => !r.correct).length,
          comboMax,
        }),
      });
      const json = await res.json();
      setSummary(json.data);
      setPhase(json.data?.cleared ? "cleared" : "failed");
    } catch {
      setSummary(null);
      setPhase(cleared ? "cleared" : "failed");
    }
  }

  function backToMap() {
    router.push(stage ? "/courses" : "/dashboard");
  }

  // ===== 加载 =====
  if (phase === "loading") {
    return (
      <div className="grid place-items-center py-24 text-ink-soft">
        <div className="animate-pulse text-5xl">{battle?.pet.emoji ?? "📖"}</div>
        <p className="mt-3">{battle ? "正在进入关卡…" : "正在出题…"}</p>
      </div>
    );
  }

  // ===== 结算：通关 =====
  if (phase === "cleared" || phase === "failed") {
    const cleared = phase === "cleared";
    const stars = summary?.stars ?? 0;
    const correctCount = results.filter((r) => r.correct).length;
    const wrong = results.filter((r) => !r.correct);
    return (
      <div className="animate-pop">
        <div className={`rounded-3xl p-6 text-center shadow-lg ring-1 ring-black/5 ${cleared ? "bg-white" : "bg-white"}`}>
          <div className={`text-6xl ${cleared ? "animate-float" : "animate-shake"}`}>
            {cleared ? battle?.pet.emoji ?? "🎉" : "😵"}
          </div>
          <h2 className={`mt-2 text-xl font-extrabold ${cleared ? "text-ink" : "text-red-500"}`}>
            {isBattle ? (cleared ? "通关成功！" : "关卡失败") : "练习完成！"}
          </h2>
          {stage && <p className="text-xs text-ink-soft">{stage.courseTitle} · 第 {stage.index} 关</p>}

          {isBattle && cleared ? (
            <div className="mt-4 flex justify-center gap-2 text-4xl">
              {[1, 2, 3].map((n) => (
                <span
                  key={n}
                  className={`inline-block ${n <= stars ? "animate-star-in" : "grayscale opacity-25"}`}
                  style={{ animationDelay: `${(n - 1) * 160}ms` }}
                >
                  ⭐
                </span>
              ))}
            </div>
          ) : !cleared ? (
            <p className="mt-3 text-sm text-ink-soft">生命值耗尽，宠物也跟着难过了…</p>
          ) : null}

          <div className="mt-3 flex items-center justify-center gap-4 text-sm text-ink-soft">
            <span>答对 {correctCount}/{results.length}</span>
            <span>🔥 最高 {comboMax} 连击</span>
          </div>

          {summary && (
            <div className="mt-4 grid grid-cols-3 gap-2">
              <Stat label="获得 XP" value={`+${summary.xpEarned ?? 0}`} color="text-brand-600" />
              <Stat label="金币" value={`+${summary.coinsEarned ?? 0}`} color="text-amber-500" />
              <Stat label="宠物经验" value={`+${summary.pet?.xpGain ?? 0}`} color="text-mint-600" />
            </div>
          )}

          {summary?.pet?.leveledUp && (
            <div className="mt-3 rounded-xl bg-mint-50 px-3 py-2 text-sm font-bold text-mint-700">
              🐾 {battle?.pet.name} 升到了 Lv.{summary.pet.level}！
            </div>
          )}
          {summary?.leveledUp && (
            <div className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-sm font-bold text-brand-700">
              🎊 你升到了 Lv.{summary.newLevel}！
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

        {wrong.length > 0 && (!cleared || !isBattle) && (
          <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <h3 className="font-bold text-ink">{isBattle ? `🟠 这一关的拦路词（${wrong.length}）` : `🟠 错题回顾（${wrong.length}）`}</h3>
            <ul className="mt-2 divide-y divide-black/5">
              {wrong.slice(0, 5).map((w) => (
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

        <div className="mt-5 space-y-3">
          {isBattle && cleared && summary?.nextStage ? (
            <button
              onClick={() => router.push(`/learn/word?stageId=${summary.nextStage.id}&size=15`)}
              className="w-full rounded-2xl bg-brand-500 py-3.5 text-lg font-extrabold text-white shadow active:scale-95"
            >
              下一关：{summary.nextStage.title} →
            </button>
          ) : null}
          <div className="flex gap-3">
            <button onClick={start} className="flex-1 rounded-2xl bg-brand-500 py-3 font-bold text-white shadow active:scale-95">
              {!isBattle ? "再来一轮" : cleared ? "再挑战（刷星级）" : "重试本关"}
            </button>
            <button onClick={backToMap} className="flex-1 rounded-2xl bg-white py-3 font-bold text-ink ring-1 ring-black/10 active:scale-95">
              {stage ? "返回地图" : "返回首页"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ===== 战斗中 =====
  const pct = (idx / questions.length) * 100;
  return (
    <div className="animate-pop">
      <SkillFx fx={fx} />
      {/* 战斗 HUD */}
      <div className="mb-3 rounded-2xl bg-white/80 p-3 shadow-sm ring-1 ring-black/5 backdrop-blur">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-lg">
            {isBattle ? (
              <>
                {Array.from({ length: battle?.maxHearts ?? 3 }).map((_, i) => (
                  <span key={i} className={i < hearts ? "" : "grayscale opacity-30"}>
                    {i < hearts ? "❤️" : "🖤"}
                  </span>
                ))}
                {shields > 0 && <span className="ml-1 text-sm font-bold text-sky-500">🛡️×{shields}</span>}
              </>
            ) : (
              <span className="text-xs font-bold text-ink-soft">🎯 训练模式</span>
            )}
          </div>
          {combo >= 2 ? (
            <span className="animate-pop rounded-full bg-orange-100 px-2 py-0.5 text-xs font-extrabold text-orange-600">
              🔥 x{combo} 连击
            </span>
          ) : (
            <span className="text-xs text-ink-soft">{stage ? `第 ${stage.index}/${stage.total} 关` : title}</span>
          )}
          {battle?.hints ? (
            <button
              onClick={useHint}
              disabled={hints <= 0 || revealed}
              className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                hints > 0 && !revealed ? "bg-amber-100 text-amber-700 active:scale-95" : "bg-black/5 text-ink-soft opacity-50"
              }`}
            >
              💡 {hints}
            </button>
          ) : null}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/10">
            <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-[10px] font-bold text-ink-soft">
            {idx + 1}/{questions.length}
          </span>
        </div>
      </div>

      {/* 宠物伙伴气泡 */}
      {battle && (
        <div className="mb-2 flex items-center justify-end gap-2 pr-1">
          <div
            className={`rounded-2xl px-3 py-1.5 text-xs font-bold shadow-sm ring-1 ring-black/5 ${
              reaction === "happy"
                ? "bg-mint-500 text-white"
                : reaction === "shield"
                  ? "bg-sky-100 text-sky-700"
                  : reaction === "wrong"
                    ? "bg-red-50 text-red-500"
                    : "bg-white text-ink-soft"
            }`}
          >
            {reaction === "happy" ? "耶！答对啦！" : reaction === "shield" ? "护盾挡住了！" : reaction === "wrong" ? (isBattle ? "呜…扣了一颗心" : "再想想～") : "加油，我陪着你"}
          </div>
          <div className={`text-3xl ${reaction === "wrong" ? "animate-shake" : "animate-float"}`}>{battle.pet.emoji}</div>
        </div>
      )}

      {title && !stage && <h1 className="mb-2 text-lg font-extrabold text-ink">{title}</h1>}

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
          const isEliminated = i === eliminated;
          let cls = "bg-white text-ink ring-1 ring-black/10";
          if (isEliminated) cls = "bg-black/[0.03] text-ink-soft/40 ring-transparent line-through";
          else if (revealed) {
            if (isAnswer) cls = "bg-mint-500 text-white ring-mint-600";
            else if (isSelected) cls = "bg-red-400 text-white ring-red-500 animate-shake";
            else cls = "bg-white text-ink-soft ring-1 ring-black/5 opacity-60";
          }
          return (
            <button
              key={i}
              onClick={() => choose(i)}
              disabled={revealed || isEliminated}
              className={`rounded-2xl px-4 py-4 text-left text-lg font-semibold shadow-sm transition active:scale-[0.98] ${cls} ${
                isEliminated ? "animate-hint-flash" : ""
              }`}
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
            {isBattle && hearts <= 0 ? "查看战果" : idx + 1 >= questions.length ? "完成" : "下一题"}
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

function SkillFx({ fx }: { fx: { type: "shield" | "hint" | "heart"; id: number } | null }) {
  if (!fx) return null;
  const sparkles = [
    { dx: "-90px", dy: "-70px", d: "0ms" },
    { dx: "90px", dy: "-60px", d: "80ms" },
    { dx: "-70px", dy: "60px", d: "140ms" },
    { dx: "80px", dy: "70px", d: "200ms" },
  ];
  return (
    <div key={fx.id} className="pointer-events-none fixed inset-0 z-50 grid place-items-center overflow-hidden">
      {fx.type === "shield" && (
        <>
          <div className="absolute inset-0 animate-shield-flash bg-sky-400/25" />
          <div className="absolute h-44 w-44 animate-ring-expand rounded-full border-4 border-sky-300/80" />
          <div className="relative animate-shield-burst text-8xl drop-shadow-[0_0_24px_rgba(56,189,248,0.9)]">🛡️</div>
          <div className="absolute top-[58%] animate-skill-label rounded-full bg-sky-500 px-4 py-1.5 text-sm font-black text-white shadow-lg">
            守护护盾 · 抵消一次失误
          </div>
        </>
      )}

      {fx.type === "hint" && (
        <>
          <div className="absolute inset-0 animate-hint-glow bg-amber-300/20" />
          <div className="relative animate-hint-burst text-7xl drop-shadow-[0_0_24px_rgba(251,191,36,0.9)]">💡</div>
          {sparkles.map((s, i) => (
            <span
              key={i}
              className="absolute animate-sparkle text-2xl"
              style={{ "--dx": s.dx, "--dy": s.dy, animationDelay: s.d } as CSSProperties}
            >
              ✨
            </span>
          ))}
          <div className="absolute top-[58%] animate-skill-label rounded-full bg-amber-500 px-4 py-1.5 text-sm font-black text-white shadow-lg">
            灵光提示 · 排除一个错误选项
          </div>
        </>
      )}

      {fx.type === "heart" && (
        <>
          <div className="absolute animate-heart-rise text-6xl drop-shadow-[0_0_24px_rgba(244,63,94,0.8)]">❤️</div>
          <div className="absolute top-[58%] animate-skill-label rounded-full bg-rose-500 px-4 py-1.5 text-sm font-black text-white shadow-lg">
            额外生命 · 本关多一颗心
          </div>
        </>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { sfx } from "@/lib/sfx";
import SkillFx, { type SkillFxState } from "@/components/SkillFx";

type Props = { stageId?: string };

type Q = { id: string; prompt: string; options: string[]; answer: number; explanation?: string | null };
type RunResult = Q & { selected: number | null; correct: boolean };
type StageMeta = { id: string; title: string; index: number; total: number; courseTitle: string };
type BattleMeta = {
  maxHearts: number;
  shield: number;
  hints: number;
  skills: { key: string; name: string; desc: string; icon: string }[];
  pet: { emoji: string; name: string; level: number };
};

export default function GrammarBossSession({ stageId }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<"loading" | "playing" | "cleared" | "failed">("loading");
  const [questions, setQuestions] = useState<Q[]>([]);
  const [sessionId, setSessionId] = useState("");
  const [stage, setStage] = useState<StageMeta | null>(null);
  const [battle, setBattle] = useState<BattleMeta | null>(null);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<RunResult[]>([]);
  const [showReview, setShowReview] = useState(false);
  const [summary, setSummary] = useState<any>(null);
  const [error, setError] = useState("");
  const [hearts, setHearts] = useState(3);
  const [shields, setShields] = useState(0);
  const [hints, setHints] = useState(0);
  const [eliminated, setEliminated] = useState<number | null>(null);
  const [combo, setCombo] = useState(0);
  const [comboMax, setComboMax] = useState(0);
  const [bossHp, setBossHp] = useState(0);
  const [bossMax, setBossMax] = useState(1);
  const [hitKey, setHitKey] = useState(0);
  const [reaction, setReaction] = useState<"idle" | "happy" | "wrong" | "shield">("idle");
  const [fx, setFx] = useState<SkillFxState>(null);
  const qStart = useRef<number>(Date.now());

  async function start() {
    setPhase("loading");
    setError("");
    setResults([]);
    setShowReview(false);
    setSummary(null);
    setIdx(0);
    setSelected(null);
    setRevealed(false);
    setCombo(0);
    setComboMax(0);
    setEliminated(null);
    setReaction("idle");
    try {
      const res = await fetch("/api/session/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "grammar", stageId, size: 10 }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "加载失败");
      setSessionId(json.data.sessionId);
      setQuestions(json.data.questions);
      setStage(json.data.stage ?? null);
      setBattle(json.data.battle ?? null);
      setHearts(json.data.battle?.maxHearts ?? 3);
      setShields(json.data.battle?.shield ?? 0);
      setHints(json.data.battle?.hints ?? 0);
      setBossHp(json.data.boss?.hp ?? 0);
      setBossMax(json.data.boss?.maxHp ?? 1);
      setPhase("playing");
      qStart.current = Date.now();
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
  }, [stageId]);

  useEffect(() => {
    if (!fx) return;
    const t = setTimeout(() => setFx(null), 1200);
    return () => clearTimeout(t);
  }, [fx]);

  useEffect(() => {
    const unlock = () => sfx.unlock();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  const q = questions[idx];

  async function choose(i: number) {
    if (!q || revealed || !sessionId || i === eliminated) return;
    setSelected(i);
    setRevealed(true);
    const correct = i === q.answer;
    const elapsed = Date.now() - qStart.current;
    setResults((r) => [...r, { ...q, selected: i, correct }]);

    if (correct) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setComboMax((m) => Math.max(m, nextCombo));
      setReaction("happy");
      const newHp = Math.max(0, bossHp - 1);
      setBossHp(newHp);
      setHitKey(Date.now());
      if (newHp <= 0) sfx.bossDown();
      else sfx.hit();
    } else {
      setCombo(0);
      if (shields > 0) {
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
      await fetch("/api/review/grammar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, correct, elapsedMs: elapsed }),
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
    if (hearts <= 0) {
      await finish(false);
      return;
    }
    if (bossHp <= 0) {
      await finish(true);
      return;
    }
    if (idx + 1 >= questions.length) {
      await finish(false);
      return;
    }
    const nextIdx = idx + 1;
    setIdx(nextIdx);
    setSelected(null);
    setRevealed(false);
    setEliminated(null);
    setReaction("idle");
    qStart.current = Date.now();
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
          bossHp: bossMax,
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

  if (phase === "loading") {
    return (
      <div className="grid place-items-center py-24 text-ink-soft">
        <div className="animate-pulse text-5xl">{battle?.pet.emoji ?? "👹"}</div>
        <p className="mt-3">{battle ? "BOSS 正在逼近…" : "正在唤醒 BOSS…"}</p>
      </div>
    );
  }

  if (phase === "cleared" || phase === "failed") {
    const cleared = phase === "cleared";
    const stars = summary?.stars ?? 0;
    const correctCount = results.filter((r) => r.correct).length;
    return (
      <div className="animate-pop">
        <div className="rounded-3xl bg-white p-6 text-center shadow-lg ring-1 ring-black/5">
          <div className={`text-6xl ${cleared ? "animate-float" : "animate-shake"}`}>{cleared ? "💀" : "👹"}</div>
          <h2 className={`mt-2 text-xl font-extrabold ${cleared ? "text-ink" : "text-red-500"}`}>
            {cleared ? "BOSS 被击败！" : "挑战失败"}
          </h2>
          {stage && <p className="text-xs text-ink-soft">{stage.courseTitle} · {stage.title}</p>}

          {cleared ? (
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
          ) : (
            <p className="mt-3 text-sm text-ink-soft">
              {hearts <= 0 ? "生命值耗尽，被 BOSS 击退了…" : `BOSS 还剩 ${bossHp} 点血，再来一次！`}
            </p>
          )}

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

        <div className="mt-5 space-y-3">
          <button onClick={start} className="w-full rounded-2xl bg-brand-500 py-3.5 text-lg font-extrabold text-white shadow active:scale-95">
            {cleared ? "再战 BOSS 🔄" : "重试本关 🔄"}
          </button>
          <p className="text-center text-[11px] text-ink-soft">重试会恢复生命与宠物技能，题目重新随机</p>
          <div className="flex gap-3">
            <button
              onClick={() => setShowReview((v) => !v)}
              disabled={results.length === 0}
              className={`flex-1 rounded-2xl py-3 text-sm font-bold ring-1 active:scale-95 ${
                results.length === 0
                  ? "bg-black/[0.03] text-ink-soft ring-transparent opacity-60"
                  : showReview
                    ? "bg-brand-50 text-brand-700 ring-brand-200"
                    : "bg-white text-ink ring-black/10"
              }`}
            >
              {showReview ? "收起解析" : `查看解析（${results.length}）`}
            </button>
            <button onClick={() => router.push("/courses")} className="flex-1 rounded-2xl bg-white py-3 text-sm font-bold text-ink ring-1 ring-black/10 active:scale-95">
              返回地图
            </button>
          </div>
        </div>

        {showReview && results.length > 0 && (
          <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-ink">📖 本局解析</h3>
              <span className="text-xs text-ink-soft">
                答对 {correctCount}/{results.length}
              </span>
            </div>
            <ul className="mt-2 divide-y divide-black/5">
              {results.map((r, i) => (
                <li key={`${r.id}-${i}`} className="py-3">
                  <div className="flex items-start gap-2">
                    <span className={`mt-0.5 text-sm ${r.correct ? "text-mint-600" : "text-red-500"}`}>
                      {r.correct ? "✅" : "❌"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink">{r.prompt}</p>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs">
                        {r.selected !== null && (
                          <span className={r.correct ? "text-mint-600" : "text-red-500"}>
                            你的答案：{r.options[r.selected]}
                          </span>
                        )}
                        {!r.correct && <span className="text-ink-soft">正确答案：{r.options[r.answer]}</span>}
                      </div>
                      {r.explanation && (
                        <p className="mt-1 rounded-lg bg-cream/70 px-2 py-1.5 text-xs leading-relaxed text-ink-soft">
                          💡 {r.explanation}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            {results.length < questions.length && (
              <p className="mt-1 text-[11px] text-ink-soft">
                本局还有 {questions.length - results.length} 题未作答，重试时会重新随机出题。
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  const hpPct = Math.max(0, Math.round((bossHp / Math.max(1, bossMax)) * 100));
  return (
    <div className="animate-pop">
      <SkillFx fx={fx} />

      {/* HUD */}
      <div className="mb-3 rounded-2xl bg-white/80 p-3 shadow-sm ring-1 ring-black/5 backdrop-blur">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-lg">
            {Array.from({ length: battle?.maxHearts ?? 3 }).map((_, i) => (
              <span key={i} className={i < hearts ? "" : "grayscale opacity-30"}>
                {i < hearts ? "❤️" : "🖤"}
              </span>
            ))}
            {shields > 0 && <span className="ml-1 text-sm font-bold text-sky-500">🛡️×{shields}</span>}
          </div>
          {combo >= 2 ? (
            <span className="animate-pop rounded-full bg-orange-100 px-2 py-0.5 text-xs font-extrabold text-orange-600">
              🔥 x{combo} 连击
            </span>
          ) : (
            <span className="text-xs text-ink-soft">{stage ? `BOSS 战 · ${stage.index}/${stage.total}` : "语法 BOSS"}</span>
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
            <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${(idx / questions.length) * 100}%` }} />
          </div>
          <span className="text-[10px] font-bold text-ink-soft">
            {idx + 1}/{questions.length}
          </span>
        </div>
      </div>

      {/* BOSS */}
      <div className="mb-3 rounded-3xl bg-gradient-to-br from-ink to-ink-soft p-4 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <div key={hitKey} className={`text-5xl ${hitKey ? "animate-boss-hit" : "animate-float"}`}>
            👹
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between text-xs opacity-90">
              <span className="font-bold">语法守卫 · BOSS</span>
              <span>{bossHp}/{bossMax}</span>
            </div>
            <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-gradient-to-r from-red-400 to-red-600 transition-all duration-500" style={{ width: `${hpPct}%` }} />
            </div>
            <div className="relative mt-1 h-4">
              {hitKey > 0 && (
                <span key={hitKey} className="absolute right-0 animate-damage-float text-sm font-black text-red-300">
                  -1
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 宠物气泡 */}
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
            {reaction === "happy" ? "打中了！继续！" : reaction === "shield" ? "护盾挡住了！" : reaction === "wrong" ? "呜…扣了一颗心" : "BOSS 交给我们！"}
          </div>
          <div className={`text-3xl ${reaction === "wrong" ? "animate-shake" : "animate-float"}`}>{battle.pet.emoji}</div>
        </div>
      )}

      <div className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-black/5">
        <p className="text-xs text-ink-soft">选择正确的词填空，击破 BOSS</p>
        <p className="mt-3 text-xl font-bold leading-relaxed text-ink">
          {q?.prompt.split("___").map((part, i, arr) => (
            <span key={i}>
              {part}
              {i < arr.length - 1 && (
                <span className="mx-1 inline-block min-w-[3rem] border-b-2 border-brand-400 text-center text-brand-500">
                  {revealed ? q!.options[q!.answer] : "___"}
                </span>
              )}
            </span>
          ))}
        </p>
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
          {q?.explanation && (
            <div className="rounded-2xl bg-cream p-3 text-sm text-ink-soft">💡 {q.explanation}</div>
          )}
          <button
            onClick={next}
            className="mt-3 w-full rounded-2xl bg-brand-500 py-3.5 text-lg font-bold text-white shadow active:scale-95"
          >
            {hearts <= 0 ? "查看战果" : bossHp <= 0 ? "击败 BOSS！" : idx + 1 >= questions.length ? "查看战果" : "下一题"}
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

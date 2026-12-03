"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { WordQuestion } from "@/lib/question";
import { speak } from "@/lib/tts";
import { sfx } from "@/lib/sfx";
import SkillFx, { type SkillFxState } from "@/components/SkillFx";

type Props = {
  courseId?: string;
  stageId?: string;
  size?: number;
  questionType?: "choose_meaning" | "choose_word" | "listen";
  title?: string;
  boss?: boolean;
};

type Tile = { id: number; ch: string };
type Outcome = "shield" | "hit" | "dead";

const WORD_TIME = 30;

function normalize(text: string) {
  return text.toLowerCase().replace(/[^a-z]/g, "");
}

function buildTiles(text: string): Tile[] {
  const letters = normalize(text).split("");
  const alphabet = "abcdefghijklmnopqrstuvwxyz".split("").sort(() => Math.random() - 0.5);
  const decoys: string[] = [];
  for (const c of alphabet) {
    if (decoys.length >= 3) break;
    if (!letters.includes(c)) decoys.push(c);
  }
  return [...letters, ...decoys].map((ch, id) => ({ id, ch })).sort(() => Math.random() - 0.5);
}

export default function SpellBattleSession({ courseId, stageId, size = 10, title, boss }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<"loading" | "playing" | "cleared" | "failed">("loading");
  const [questions, setQuestions] = useState<WordQuestion[]>([]);
  const [sessionId, setSessionId] = useState("");
  const [stage, setStage] = useState<any>(null);
  const [bossStage, setBossStage] = useState(false);
  const [battle, setBattle] = useState<any>(null);
  const [idx, setIdx] = useState(0);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [picked, setPicked] = useState<Tile[]>([]);
  const [results, setResults] = useState<{ wordId: string; correct: boolean }[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [error, setError] = useState("");
  const [hearts, setHearts] = useState(3);
  const [shields, setShields] = useState(0);
  const [hints, setHints] = useState(0);
  const [combo, setCombo] = useState(0);
  const [comboMax, setComboMax] = useState(0);
  const [enemyHp, setEnemyHp] = useState(0);
  const [enemyMax, setEnemyMax] = useState(1);
  const [remaining, setRemaining] = useState(WORD_TIME);
  const [locked, setLocked] = useState(false);
  const [peek, setPeek] = useState(false);
  const [hitKey, setHitKey] = useState(0);
  const [reaction, setReaction] = useState<"idle" | "happy" | "wrong" | "shield">("idle");
  const [fx, setFx] = useState<SkillFxState>(null);
  const [showReview, setShowReview] = useState(false);

  const heartsRef = useRef(3);
  const shieldsRef = useRef(0);
  const enemyRef = useRef(0);
  const enemyMaxRef = useRef(1);
  const comboRef = useRef(0);
  const comboMaxRef = useRef(0);
  const resultsRef = useRef<{ wordId: string; correct: boolean }[]>([]);

  const q = questions[idx];
  const target = q ? normalize(q.word.text) : "";
  const isBoss = boss || bossStage;

  async function start() {
    setPhase("loading");
    setError("");
    setSummary(null);
    setResults([]);
    resultsRef.current = [];
    setIdx(0);
    setPicked([]);
    setTiles([]);
    setCombo(0);
    comboRef.current = 0;
    setComboMax(0);
    comboMaxRef.current = 0;
    setPeek(false);
    setReaction("idle");
    setShowReview(false);
    setLocked(false);
    try {
      const body: any = { type: "word", size };
      if (courseId) body.courseId = courseId;
      if (stageId) body.stageId = stageId;
      const res = await fetch("/api/session/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "加载失败");
      setSessionId(json.data.sessionId);
      setQuestions(json.data.questions);
      setStage(json.data.stage ?? null);
      setBossStage(Boolean(json.data.bossStage));
      setBattle(json.data.battle ?? null);
      setHearts(json.data.battle?.maxHearts ?? 3);
      heartsRef.current = json.data.battle?.maxHearts ?? 3;
      setShields(json.data.battle?.shield ?? 0);
      shieldsRef.current = json.data.battle?.shield ?? 0;
      setHints(json.data.battle?.hints ?? 0);
      setEnemyHp(json.data.boss?.hp ?? 0);
      enemyRef.current = json.data.boss?.hp ?? 0;
      setEnemyMax(json.data.boss?.maxHp ?? 1);
      enemyMaxRef.current = json.data.boss?.maxHp ?? 1;
      setRemaining(WORD_TIME);
      setPhase("playing");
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
  }, [courseId, stageId, size]);

  // 切题：重置字母牌与倒计时
  useEffect(() => {
    if (!questions[idx]) return;
    setTiles(buildTiles(questions[idx].word.text));
    setPicked([]);
    setPeek(false);
    setRemaining(WORD_TIME);
    setLocked(false);
    setReaction("idle");
  }, [idx, questions]);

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

  // 倒计时
  useEffect(() => {
    if (phase !== "playing" || locked) return;
    const t = setInterval(() => setRemaining((r) => Math.max(0, +(r - 0.1).toFixed(1))), 100);
    return () => clearInterval(t);
  }, [phase, locked]);

  useEffect(() => {
    if (phase === "playing" && !locked && remaining <= 0) handleTimeout();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, phase, locked]);

  function applyLifeLoss(): Outcome {
    const s = shieldsRef.current;
    if (s > 0) {
      shieldsRef.current = s - 1;
      setShields(s - 1);
      return "shield";
    }
    const h = Math.max(0, heartsRef.current - 1);
    heartsRef.current = h;
    setHearts(h);
    return h > 0 ? "hit" : "dead";
  }

  function logReview(correct: boolean) {
    if (!q || !sessionId) return;
    fetch("/api/review/word", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, wordId: q.wordId, correct, elapsedMs: 2000 }),
    }).catch(() => {});
  }

  function resolveCorrect() {
    if (!q) return;
    setLocked(true);
    setReaction("happy");
    setHitKey(Date.now());
    sfx.hit();
    const next = Math.max(0, enemyRef.current - 1);
    enemyRef.current = next;
    setEnemyHp(next);
    const nc = comboRef.current + 1;
    comboRef.current = nc;
    comboMaxRef.current = Math.max(comboMaxRef.current, nc);
    setCombo(nc);
    setComboMax(comboMaxRef.current);
    logReview(true);
    resultsRef.current = [...resultsRef.current, { wordId: q.wordId, correct: true }];
    setResults(resultsRef.current);
    setTimeout(() => {
      if (next <= 0) {
        sfx.bossDown();
        finish(true);
      } else {
        advance();
      }
    }, 900);
  }

  function resolveWrong() {
    const outcome = applyLifeLoss();
    if (outcome === "shield") {
      setReaction("shield");
      setFx({ type: "shield", id: Date.now() });
      sfx.shield();
    } else {
      setReaction("wrong");
      sfx.damage();
    }
    setPicked([]);
    if (outcome === "dead") {
      setLocked(true);
      logReview(false);
      resultsRef.current = [...resultsRef.current, { wordId: q!.wordId, correct: false }];
      setResults(resultsRef.current);
      finish(false);
    }
  }

  function handleTimeout() {
    if (locked || !q) return;
    setLocked(true);
    const outcome = applyLifeLoss();
    if (outcome === "shield") {
      setReaction("shield");
      setFx({ type: "shield", id: Date.now() });
      sfx.shield();
    } else {
      setReaction("wrong");
      sfx.damage();
    }
    logReview(false);
    resultsRef.current = [...resultsRef.current, { wordId: q.wordId, correct: false }];
    setResults(resultsRef.current);
    if (outcome === "dead") {
      finish(false);
      return;
    }
    setTimeout(() => advance(), 700);
  }

  function advance() {
    if (idx + 1 >= questions.length) {
      finish(false);
      return;
    }
    setIdx((i) => i + 1);
  }

  function pick(tile: Tile) {
    if (locked || phase !== "playing" || picked.some((p) => p.id === tile.id)) return;
    const next = [...picked, tile];
    setPicked(next);
    if (next.length >= target.length) {
      const guess = next.map((p) => p.ch).join("");
      if (guess === target) resolveCorrect();
      else resolveWrong();
    }
  }

  function backspace() {
    if (locked) return;
    setPicked((p) => p.slice(0, -1));
  }

  function useHint() {
    if (hints <= 0 || locked || peek) return;
    setHints((h) => h - 1);
    setPeek(true);
    setReaction("happy");
    setFx({ type: "hint", id: Date.now() });
    sfx.hint();
    setTimeout(() => setPeek(false), 1600);
  }

  async function finish(cleared: boolean) {
    setLocked(true);
    setPhase("loading");
    try {
      const res = await fetch("/api/battle/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          stageId,
          heartsLeft: cleared ? heartsRef.current : 0,
          heartsMax: battle?.maxHearts ?? 3,
          mistakes: resultsRef.current.filter((r) => !r.correct).length,
          comboMax: comboMaxRef.current,
          bossHp: enemyMaxRef.current,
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

  // ===== loading =====
  if (phase === "loading") {
    return (
      <div className="grid place-items-center py-24 text-ink-soft">
        <div className="animate-pulse text-5xl">{battle?.pet.emoji ?? "📖"}</div>
        <p className="mt-3">{battle ? "正在进入战斗…" : "正在出题…"}</p>
      </div>
    );
  }

  // ===== 结算 =====
  if (phase === "cleared" || phase === "failed") {
    const cleared = phase === "cleared";
    const stars = summary?.stars ?? 0;
    const wrong = results.filter((r) => !r.correct);
    const byId = new Map(questions.map((qq) => [qq.wordId, qq]));
    return (
      <div className="animate-pop">
        <div className="rounded-3xl bg-white p-6 text-center shadow-lg ring-1 ring-black/5">
          <div className={`text-6xl ${cleared ? "animate-float" : "animate-shake"}`}>{cleared ? "💀" : isBoss ? "👹" : "👾"}</div>
          <h2 className={`mt-2 text-xl font-extrabold ${cleared ? "text-ink" : "text-red-500"}`}>
            {cleared ? (isBoss ? "BOSS 被击败！" : "敌人被击败！") : "挑战失败"}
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
              {heartsRef.current <= 0 ? "生命值耗尽，被击退了…" : `敌人还剩 ${enemyRef.current} 点血，再试一次！`}
            </p>
          )}

          <div className="mt-3 flex items-center justify-center gap-4 text-sm text-ink-soft">
            <span>拼对 {results.filter((r) => r.correct).length}/{results.length}</span>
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
        </div>

        <div className="mt-5 space-y-3">
          <button onClick={start} className="w-full rounded-2xl bg-brand-500 py-3.5 text-lg font-extrabold text-white shadow active:scale-95">
            {cleared ? "再战一局 🔄" : "重试本关 🔄"}
          </button>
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
            <button onClick={() => router.push(stage ? "/courses" : "/dashboard")} className="flex-1 rounded-2xl bg-white py-3 text-sm font-bold text-ink ring-1 ring-black/10 active:scale-95">
              {stage ? "返回地图" : "返回首页"}
            </button>
          </div>
        </div>

        {showReview && results.length > 0 && (
          <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <h3 className="font-bold text-ink">📖 本局单词解析</h3>
            <ul className="mt-2 divide-y divide-black/5">
              {results.map((r, i) => {
                const wq = byId.get(r.wordId);
                return (
                  <li key={`${r.wordId}-${i}`} className="flex items-start gap-2 py-3">
                    <span className={`mt-0.5 text-sm ${r.correct ? "text-mint-600" : "text-red-500"}`}>
                      {r.correct ? "✅" : "❌"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-ink">{wq?.word.text}</p>
                      <p className="text-xs text-ink-soft">{wq?.word.meaning}</p>
                      {wq?.word.example && <p className="mt-1 text-[11px] text-ink-soft opacity-80">{wq.word.example}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    );
  }

  // ===== 战斗 =====
  const hpPct = Math.max(0, Math.round((enemyHp / Math.max(1, enemyMax)) * 100));
  const timePct = Math.max(0, Math.round((remaining / WORD_TIME) * 100));
  const filled = picked.length;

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
            <span className="text-xs text-ink-soft">{stage ? `${stage.index}/${stage.total} 关` : title}</span>
          )}
          {battle?.hints ? (
            <button
              onClick={useHint}
              disabled={hints <= 0 || locked || peek}
              className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                hints > 0 && !locked && !peek ? "bg-amber-100 text-amber-700 active:scale-95" : "bg-black/5 text-ink-soft opacity-50"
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

      {/* 敌人 */}
      <div className="mb-3 rounded-3xl bg-gradient-to-br from-ink to-ink-soft p-4 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <div key={hitKey} className={`text-5xl ${hitKey ? "animate-boss-hit" : "animate-float"}`}>
            {isBoss ? "👹" : "👾"}
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between text-xs opacity-90">
              <span className="font-bold">{isBoss ? "单词守卫 · BOSS" : "单词小怪"}</span>
              <span>{enemyHp}/{enemyMax}</span>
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
            {reaction === "happy" ? "拼对啦！打它！" : reaction === "shield" ? "护盾挡住了！" : reaction === "wrong" ? "拼错了，小心！" : "慢慢拼，我掩护你"}
          </div>
          <div className={`text-3xl ${reaction === "wrong" ? "animate-shake" : "animate-float"}`}>{battle.pet.emoji}</div>
        </div>
      )}

      {/* 题目 */}
      <div className="rounded-3xl bg-white p-5 shadow-lg ring-1 ring-black/5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-ink-soft">拼出这个单词，向敌人施法</p>
            <h2 className="mt-1 text-2xl font-black text-ink">{q?.word.meaning}</h2>
            {q?.word.phonetic && <p className="text-sm text-ink-soft">/{q.word.phonetic}/</p>}
          </div>
          <button
            onClick={() => q && speak(q.word.text)}
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-100 text-2xl active:scale-95"
            aria-label="播放发音"
          >
            🔊
          </button>
        </div>

        {/* 时间条 */}
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/10">
          <div
            className={`h-full rounded-full transition-all ${timePct > 40 ? "bg-mint-500" : timePct > 15 ? "bg-amber-400" : "bg-red-500"}`}
            style={{ width: `${timePct}%` }}
          />
        </div>

        {/* 拼写槽 */}
        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {Array.from({ length: target.length }).map((_, i) => {
            const ch = picked[i]?.ch;
            const ghost = peek && !ch ? target[i] : null;
            return (
              <span
                key={i}
                className={`grid h-11 w-9 place-items-center rounded-lg border-b-2 text-xl font-black uppercase ${
                  ch ? "border-brand-500 bg-brand-50 text-brand-700" : "border-black/20 bg-black/[0.02] text-ink-soft/40"
                }`}
              >
                {ch ?? ghost ?? ""}
              </span>
            );
          })}
        </div>

        {peek && <p className="mt-2 text-center text-xs font-bold text-amber-600">灵光提示：{target}</p>}

        {/* 撤销 */}
        <div className="mt-3 flex justify-center">
          <button
            onClick={backspace}
            disabled={locked || picked.length === 0}
            className="rounded-full bg-black/5 px-4 py-1.5 text-xs font-bold text-ink-soft active:scale-95 disabled:opacity-40"
          >
            ⌫ 撤回
          </button>
        </div>
      </div>

      {/* 字母牌 */}
      <div className="mt-3 grid grid-cols-5 gap-2">
        {tiles.map((tile) => {
          const used = picked.some((p) => p.id === tile.id);
          return (
            <button
              key={tile.id}
              onClick={() => pick(tile)}
              disabled={used || locked}
              className={`aspect-square rounded-2xl text-2xl font-black uppercase shadow-sm transition active:scale-95 ${
                used ? "bg-black/[0.04] text-ink-soft/30 shadow-none" : "bg-white text-ink ring-1 ring-black/10 hover:bg-brand-50"
              }`}
            >
              {tile.ch}
            </button>
          );
        })}
      </div>

      {locked && phase === "playing" && (
        <p className="mt-3 text-center text-sm font-bold text-ink-soft">
          {reaction === "happy" ? "⚡ 施法成功！" : reaction === "shield" ? "🛡️ 护盾挡下了反击" : "💥 受到反击…"}
        </p>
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

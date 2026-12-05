"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { EncounterConfig } from "@/game/types";
import { MINIGAME_DEFS } from "@/game/content/minigames";
import { spellTimeSec } from "@/game/core/rewards";
import {
  createBattleState, castCorrect, castWrong, castChallengeSuccess, useSkill, tick, type BattleState,
  SENTENCE_GOLD, CHALLENGE_EVERY_COMBO, HINT_REVEAL_MS, SLOW_BONUS_MS,
} from "@/game/core/battle";
import {
  createAssembleRun, selectCard, pickTile, undoPick, completeCurrent, failCurrent,
  offerChallenge, goldFor, hintUntil, type AssembleRun, type AssembleUnit, type AssembleVariant,
} from "@/game/engines/assemble";
import {
  createSequenceRun, selectToken, completeSentence, resetUnit, hintUntil as seqHintUntil,
  type SequenceRun, type SequenceVariant,
} from "@/game/engines/sequence";
import PetAvatar from "../game/PetAvatar";
import TrialIntroCard from "./TrialIntroCard";
import BattleResult from "./BattleResult";
import BattleStage, { type StageEvent } from "./BattleStage";
import AssembleBoard from "./AssembleBoard";
import SequenceBoard from "./SequenceBoard";

type Phase = "loading" | "intro" | "playing" | "result";
type Run = AssembleRun | SequenceRun;
type ResultItem = { wordId: string; text: string; meaning: string; correct: boolean };

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type StageEventPayload = DistributiveOmit<StageEvent, "id">;

// 演出节奏：让怪物或灵狐先做完胜负动作，再进结算
const WIN_BEAT_MS = 1750;
const LOSE_BEAT_MS = 1300;

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export default function BattleScreen({
  stageId,
  backHref = "/camp",
}: {
  stageId: string;
  backHref?: string;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("loading");
  const [enc, setEnc] = useState<EncounterConfig | null>(null);
  const [battle, setBattle] = useState<BattleState | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [unitMsLeft, setUnitMsLeft] = useState(0);
  const [unitMsTotal, setUnitMsTotal] = useState(0);
  const [locked, setLocked] = useState(false);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<ResultItem[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [stageEvent, setStageEvent] = useState<StageEvent | null>(null);

  const battleRef = useRef<BattleState | null>(null);
  const runRef = useRef<Run | null>(null);
  const encRef = useRef<EncounterConfig | null>(null);
  const finishedRef = useRef(false);
  const lockedRef = useRef(false);
  const stageSeq = useRef(0);

  useEffect(() => { battleRef.current = battle; }, [battle]);
  useEffect(() => { runRef.current = run; }, [run]);
  useEffect(() => { encRef.current = enc; }, [enc]);
  useEffect(() => { lockedRef.current = locked; }, [locked]);

  const engine = enc ? MINIGAME_DEFS[enc.minigame].engine : null;

  function fire(payload: StageEventPayload) {
    setStageEvent({ ...payload, id: ++stageSeq.current } as StageEvent);
  }

  function unitMsFor(e: EncounterConfig, r: Run | null): number {
    if (!r || !r.current) return e.enemy.baseTimeSec * 1000;
    if (MINIGAME_DEFS[e.minigame].engine === "sequence") {
      return e.enemy.baseTimeSec * 1000;
    }
    const len = r.current.text.replace(/[^a-zA-Z]/g, "").length;
    return spellTimeSec(len, e.enemy.timeScale) * 1000;
  }

  async function start() {
    setPhase("loading");
    setError("");
    setSummary(null);
    setResults([]);
    setLocked(false);
    setPaused(false);
    finishedRef.current = false;
    try {
      const res = await fetch("/api/game/encounter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stageId }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "加载失败");
      const data: EncounterConfig = json.data as EncounterConfig;
      const def = MINIGAME_DEFS[data.minigame];
      const nextBattle = createBattleState({
        maxHearts: data.maxHearts,
        enemyHp: data.enemyMaxHp,
        shield: data.pet.shield,
        hint: data.pet.hint,
        slow: data.pet.slow,
        chargeIntervalMs: data.enemy.chargeIntervalMs,
      });
      const nextRun: Run =
        def.engine === "assemble"
          ? createAssembleRun(data.words, { variant: data.minigame as AssembleVariant, decoys: data.enemy.decoys }, data.challengeWords)
          : createSequenceRun(data.sentences, data.minigame as SequenceVariant);
      setEnc(data);
      setBattle(nextBattle);
      setRun(nextRun);
      const ms = unitMsFor(data, nextRun);
      setUnitMsLeft(ms);
      setUnitMsTotal(ms);
      setPhase("intro");
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
      setPhase("result");
    }
  }

  useEffect(() => {
    void start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageId]);

  // 蓄力心跳（暂停时冻结）
  useEffect(() => {
    if (phase !== "playing" || paused) return;
    const id = setInterval(() => {
      setBattle((b) => (b ? tick(b, 100) : b));
    }, 100);
    return () => clearInterval(id);
  }, [phase, paused]);

  // 单题倒计时：仅在有当前单位且未暂停时推进
  useEffect(() => {
    if (phase !== "playing" || locked || paused) return;
    const id = setInterval(() => {
      if (!runRef.current?.current) return;
      setUnitMsLeft((ms) => Math.max(0, ms - 100));
    }, 100);
    return () => clearInterval(id);
  }, [phase, locked, paused]);

  useEffect(() => {
    if (phase === "playing" && !paused && !lockedRef.current && unitMsLeft <= 0 && battleRef.current?.phase === "playing") {
      void handleTimeout();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unitMsLeft, phase, paused]);

  async function review(
    wordId: string,
    correct: boolean,
    opts: { shielded?: boolean; challenge?: boolean } = {},
  ) {
    const e = encRef.current;
    if (!e) return;
    await fetch("/api/review/word", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: e.sessionId, wordId, correct,
        shielded: opts.shielded, challenge: opts.challenge,
      }),
    }).catch(() => {});
  }

  function pushResult(item: ResultItem) {
    setResults((prev) => [...prev, item]);
  }

  function currentInfo(r: Run): { wordId: string; text: string; meaning: string } {
    const u = r.current!;
    return { wordId: u.wordId, text: u.text, meaning: u.meaning };
  }

  function lockBriefly() {
    setLocked(true);
    setTimeout(() => setLocked(false), 700);
  }

  function resetTimerFor(nextRun: Run) {
    const e = encRef.current;
    if (!e) return;
    const ms = unitMsFor(e, nextRun);
    setUnitMsLeft(ms);
    setUnitMsTotal(ms);
  }

  async function finish(cleared: boolean, bOverride?: BattleState | null) {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const e = encRef.current;
    const b = bOverride ?? battleRef.current;
    if (!e) return;
    try {
      const res = await fetch("/api/game/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: e.sessionId, stageId: e.stageId, bonusGold: b?.gold ?? 0 }),
      });
      const json = await res.json();
      setSummary(json.ok ? json.data : { cleared, stars: 0 });
    } catch {
      setSummary({ cleared, stars: 0 });
    }
    setPhase("result");
  }

  async function handleTimeout() {
    const b = battleRef.current;
    const r = runRef.current;
    const e = encRef.current;
    if (!b || !r || !e || !r.current) return;
    setLocked(true);
    const shielded = b.shieldActive;
    const nextBattle = castWrong(b);
    setBattle(nextBattle);
    fire(shielded ? { kind: "shieldAbsorb" } : { kind: "wrong", heartsLeft: nextBattle.hearts });
    pushResult({ ...currentInfo(r), correct: false });
    await review(r.current.wordId, false, { shielded });
    const nextRun = MINIGAME_DEFS[e.minigame].engine === "assemble"
      ? failCurrent(r as AssembleRun)
      : resetUnit(r as SequenceRun);
    setRun(nextRun);
    resetTimerFor(nextRun);
    if (nextBattle.phase === "failed") {
      setTimeout(() => fire({ kind: "defeat" }), 420);
      await sleep(LOSE_BEAT_MS);
      await finish(false, nextBattle);
    } else {
      lockBriefly();
    }
  }

  async function handleBoardOutcome(outcome: "word" | "sentence" | "wrong") {
    const b = battleRef.current;
    const r = runRef.current;
    const e = encRef.current;
    if (!b || !r || !e || !r.current || lockedRef.current) return;
    setLocked(true);

    if (outcome === "wrong") {
      const shielded = b.shieldActive;
      const nextBattle = castWrong(b);
      setBattle(nextBattle);
      fire(shielded ? { kind: "shieldAbsorb" } : { kind: "wrong", heartsLeft: nextBattle.hearts });
      pushResult({ ...currentInfo(r), correct: false });
      await review(r.current.wordId, false, { shielded });
      const nextRun = MINIGAME_DEFS[e.minigame].engine === "assemble"
        ? failCurrent(r as AssembleRun)
        : resetUnit(r as SequenceRun);
      setRun(nextRun);
      resetTimerFor(nextRun);
      if (nextBattle.phase === "failed") {
        setTimeout(() => fire({ kind: "defeat" }), 420);
        await sleep(LOSE_BEAT_MS);
        await finish(false, nextBattle);
      } else {
        lockBriefly();
      }
      return;
    }

    const unit = r.current;
    const isChallenge = (unit as AssembleUnit).challenge === true;
    const gold = MINIGAME_DEFS[e.minigame].engine === "assemble"
      ? goldFor(unit as AssembleUnit)
      : SENTENCE_GOLD;
    const nextBattle = isChallenge ? castChallengeSuccess(b) : castCorrect(b, gold);
    setBattle(nextBattle);
    pushResult({ ...currentInfo(r), correct: true });

    const cleared = nextBattle.phase === "cleared";
    fire({
      kind: "spell",
      gold,
      fusion: nextBattle.combo % CHALLENGE_EVERY_COMBO === 0,
      challenge: isChallenge,
      combo: nextBattle.combo,
    });
    if (cleared) {
      setTimeout(() => fire({ kind: "victory" }), 460);
    }

    await review(unit.wordId, true, { challenge: isChallenge });

    let nextRun: Run;
    if (MINIGAME_DEFS[e.minigame].engine === "assemble") {
      let ar = completeCurrent(r as AssembleRun);
      if (e.minigame === "spell" && nextBattle.combo % CHALLENGE_EVERY_COMBO === 0) {
        ar = offerChallenge(ar);
      }
      nextRun = ar;
    } else {
      nextRun = completeSentence(r as SequenceRun);
    }
    setRun(nextRun);
    resetTimerFor(nextRun);

    if (cleared) {
      await sleep(WIN_BEAT_MS);
      await finish(true, nextBattle);
    } else {
      lockBriefly();
    }
  }

  function handleSkill(skill: "shield" | "hint" | "slow") {
    const b = battleRef.current;
    const e = encRef.current;
    const r = runRef.current;
    if (!b || !e || !r || b.phase !== "playing") return;
    if (b.skills[skill] <= 0) return;
    if (skill === "shield" && b.shieldActive) return;
    setBattle(useSkill(b, skill));
    fire({ kind: "skill", skill });
    if (skill === "hint") {
      setRun(MINIGAME_DEFS[e.minigame].engine === "assemble"
        ? hintUntil(r as AssembleRun, HINT_REVEAL_MS, Date.now())
        : seqHintUntil(r as SequenceRun, HINT_REVEAL_MS, Date.now()));
    }
    if (skill === "slow") {
      setUnitMsLeft((ms) => ms + SLOW_BONUS_MS);
      setUnitMsTotal((ms) => ms + SLOW_BONUS_MS);
    }
  }

  if (phase === "loading") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-[#171239] via-[#221a4d] to-[#131032] px-4 text-white">
        <div className="actor-bob-slow h-28 w-28">
          <PetAvatar />
        </div>
        <p className="mt-3 text-sm font-bold text-white/75">正在进入试炼…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-[#171239] via-[#221a4d] to-[#131032] px-4 text-white">
        <div className="game-card w-full rounded-3xl p-6 text-center">
          <p className="text-sm font-bold text-rose-300">{error}</p>
          <button
            type="button"
            onClick={() => router.push(backHref)}
            className="game-btn-gold mt-4 px-6 py-2.5 text-sm font-black text-white"
          >
            返回地图
          </button>
        </div>
      </div>
    );
  }

  if (phase === "intro" && enc) {
    return (
      <TrialIntroCard
        enc={enc}
        onStart={() => {
          setPhase("playing");
          setUnitMsLeft(unitMsFor(enc, run));
        }}
        onBack={() => router.push(backHref)}
      />
    );
  }

  if (phase === "result") {
    return (
      <BattleResult
        enc={enc}
        summary={summary}
        results={results}
        onRetry={() => void start()}
        onBack={() => router.push(backHref)}
      />
    );
  }

  if (!enc || !battle || !run) return null;

  const hintActive = "hintUntilMs" in run ? run.hintUntilMs > Date.now() : false;
  const def = MINIGAME_DEFS[enc.minigame];

  return (
    <BattleStage
      battle={battle}
      enemy={enc.enemy}
      petSpecies={enc.pet.species}
      petCosmetics={enc.pet.cosmetics}
      minigameLabel={def.name}
      unitMsLeft={unitMsLeft}
      unitMsTotal={unitMsTotal}
      event={stageEvent}
      paused={paused}
      onPauseChange={setPaused}
      onExit={() => router.push(backHref)}
      onSkill={handleSkill}
    >
      {engine === "assemble" ? (
        <AssembleBoard
          variant={enc.minigame as AssembleVariant}
          run={run as AssembleRun}
          hintActive={hintActive}
          hazardSeq={battle.hazardSeq}
          disabled={locked}
          onSelectCard={(wordId) => {
            const nextRun = selectCard(run as AssembleRun, wordId);
            setRun(nextRun);
            resetTimerFor(nextRun);
          }}
          onPickTile={(tileId, correctSoFar) => {
            fire({ kind: "letter", ok: correctSoFar });
            const res = pickTile(run as AssembleRun, tileId);
            setRun(res.run);
            if (res.outcome === "word" || res.outcome === "wrong") void handleBoardOutcome(res.outcome);
          }}
          onUndo={() => setRun(undoPick(run as AssembleRun))}
          onSpeak={() => {
            const text = (run as AssembleRun).current?.text;
            if (text) import("@/lib/tts").then((m) => m.speak(text));
          }}
        />
      ) : (
        <SequenceBoard
          variant={enc.minigame as SequenceVariant}
          run={run as SequenceRun}
          hintActive={hintActive}
          hazardSeq={battle.hazardSeq}
          disabled={locked}
          onSelectToken={(token) => {
            const res = selectToken(run as SequenceRun, token);
            setRun(res.run);
            if (res.outcome === "pending") {
              fire({ kind: "letter", ok: true });
            } else if (res.outcome === "sentence" || res.outcome === "wrong") {
              void handleBoardOutcome(res.outcome);
            }
          }}
        />
      )}
    </BattleStage>
  );
}

"use client";

// 战斗舞台：手绘月光夜空场景 + 灵狐与怪物 + HUD + 打击感特效层 + 安全退出确认弹窗。
// 视觉全部由手绘插画、CSS 与 SVG 组成，游戏规则仍在 BattleScreen / game/core 中。

import { useCallback, useEffect, useRef, useState } from "react";
import type { BattleSkill, BattleState } from "@/game/core/battle";
import type { EnemyDef } from "@/game/types";
import { playSfx, isSfxMuted, setSfxMuted } from "@/lib/sfx";
import { ExitIcon, SwordIcon } from "@/components/game/GameIcons";
import type { EquippedCosmetics } from "@/game/content/cosmetics";
import PetAvatar from "../game/PetAvatar";
import Monster from "./actors/Monster";
import { withBasePath } from "@/lib/basePath";

export type StageEvent =
  | { id: number; kind: "letter"; ok: boolean }
  | { id: number; kind: "spell"; gold: number; fusion: boolean; challenge: boolean; combo: number }
  | { id: number; kind: "wrong"; heartsLeft: number }
  | { id: number; kind: "shieldAbsorb" }
  | { id: number; kind: "skill"; skill: BattleSkill }
  | { id: number; kind: "victory" }
  | { id: number; kind: "defeat" };

type FxItem =
  | { key: string; kind: "bolt"; x: number; y: number; dx: number; dy: number; mint?: boolean }
  | { key: string; kind: "spark"; x: number; y: number; tx: number; ty: number; color: string; size: number; delay: number }
  | { key: string; kind: "dmg"; x: number; y: number; text: string; tone: string; delay: number; big?: boolean }
  | { key: string; kind: "coin"; x: number; y: number; dx: number; dy: number; delay: number }
  | { key: string; kind: "fog"; x: number; y: number; dx: number; dy: number }
  | { key: string; kind: "ring"; x: number; y: number; color: string; size: number; delay: number }
  | { key: string; kind: "slash"; x: number; y: number; delay: number };

const STARS = [
  [6, 12], [14, 30], [22, 8], [31, 22], [40, 10], [48, 26], [57, 7], [66, 18],
  [75, 28], [84, 9], [91, 24], [10, 44], [26, 38], [44, 42], [62, 40], [80, 44],
];
const FLIES = [
  { left: "12%", top: "58%", delay: 0 }, { left: "30%", top: "70%", delay: 1.2 },
  { left: "48%", top: "62%", delay: 2.1 }, { left: "66%", top: "74%", delay: 0.6 },
  { left: "82%", top: "64%", delay: 1.7 }, { left: "55%", top: "52%", delay: 2.6 },
];

function isReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function BattleStage({
  battle,
  enemy,
  petSpecies = "fox",
  petCosmetics,
  minigameLabel,
  unitMsLeft,
  unitMsTotal,
  event,
  paused,
  onPauseChange,
  onExit,
  onSkill,
  children,
}: {
  battle: BattleState;
  enemy: EnemyDef;
  petSpecies?: string;
  petCosmetics?: EquippedCosmetics;
  minigameLabel: string;
  unitMsLeft: number;
  unitMsTotal: number;
  event: StageEvent | null;
  paused: boolean;
  onPauseChange: (paused: boolean) => void;
  onExit: () => void;
  onSkill: (skill: BattleSkill) => void;
  children: React.ReactNode;
}) {
  const stageRef = useRef<HTMLElement | null>(null);
  const worldRef = useRef<HTMLDivElement | null>(null);
  const petRef = useRef<HTMLDivElement | null>(null);
  const monsterRef = useRef<HTMLDivElement | null>(null);
  const coinRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const exitDialogRef = useRef<HTMLDialogElement | null>(null);

  const [petAnim, setPetAnim] = useState("");
  const [monsterAnim, setMonsterAnim] = useState("");
  const [brokenHeart, setBrokenHeart] = useState(-1);
  const [flash, setFlash] = useState<"" | "red" | "green" | "gold">("");
  const [fxItems, setFxItems] = useState<FxItem[]>([]);
  const [muted, setMuted] = useState(false);

  const tempTimers = useRef<number[]>([]);
  const petTimer = useRef<number | null>(null);
  const monsterTimer = useRef<number | null>(null);
  const flashTimer = useRef<number | null>(null);
  const fxKey = useRef(0);
  const trauma = useRef(0);
  const shakeRaf = useRef(0);
  const prevHazard = useRef(0);

  useEffect(() => {
    // 静音开关存在 localStorage，只能挂载后同步，避免服务端/客户端水合不一致
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMuted(isSfxMuted());
  }, []);

  useEffect(() => {
    const dialog = exitDialogRef.current;
    if (!dialog) return;
    if (paused && !dialog.open) {
      dialog.showModal();
    } else if (!paused && dialog.open) {
      dialog.close();
    }
  }, [paused]);

  useEffect(() => {
    const timers = tempTimers.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      if (petTimer.current) window.clearTimeout(petTimer.current);
      if (monsterTimer.current) window.clearTimeout(monsterTimer.current);
      if (flashTimer.current) window.clearTimeout(flashTimer.current);
      if (shakeRaf.current) cancelAnimationFrame(shakeRaf.current);
    };
  }, []);

  const later = useCallback((ms: number, fn: () => void) => {
    const t = window.setTimeout(fn, ms);
    tempTimers.current.push(t);
    return t;
  }, []);

  const playPet = useCallback((cls: string, ms: number) => {
    if (petTimer.current) window.clearTimeout(petTimer.current);
    setPetAnim(cls);
    petTimer.current = window.setTimeout(() => setPetAnim(""), ms);
  }, []);

  const playMonster = useCallback((cls: string, ms: number) => {
    if (monsterTimer.current) window.clearTimeout(monsterTimer.current);
    setMonsterAnim(cls);
    monsterTimer.current = window.setTimeout(() => setMonsterAnim(""), ms);
  }, []);

  const doFlash = useCallback((color: "red" | "green" | "gold") => {
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    setFlash(color);
    flashTimer.current = window.setTimeout(() => setFlash(""), 420);
  }, []);

  const addTrauma = useCallback((amount: number) => {
    if (isReducedMotion()) return;
    trauma.current = Math.min(1, trauma.current + amount);
    if (shakeRaf.current) return;
    const loop = () => {
      const world = worldRef.current;
      const tr = trauma.current;
      if (!world) {
        shakeRaf.current = 0;
        return;
      }
      if (tr <= 0.002) {
        world.style.transform = "";
        shakeRaf.current = 0;
        return;
      }
      const s = tr * tr;
      const t = performance.now() / 1000;
      world.style.transform =
        `translate3d(${(9 * s * Math.sin(t * 31)).toFixed(2)}px, ${(5 * s * Math.sin(t * 43 + 1.2)).toFixed(2)}px, 0) ` +
        `rotate(${(0.7 * s * Math.sin(t * 27 + 0.6)).toFixed(2)}deg)`;
      trauma.current = Math.max(0, tr - 0.034);
      shakeRaf.current = requestAnimationFrame(loop);
    };
    shakeRaf.current = requestAnimationFrame(loop);
  }, []);

  const spawn = useCallback((item: FxItem, life: number) => {
    setFxItems((list) => [...list, item]);
    later(life, () => setFxItems((list) => list.filter((i) => i.key !== item.key)));
  }, [later]);

  const measure = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return null;
    const s = stage.getBoundingClientRect();
    const pet = petRef.current?.getBoundingClientRect();
    const mon = monsterRef.current?.getBoundingClientRect();
    const coin = coinRef.current?.getBoundingClientRect();
    const panel = panelRef.current?.getBoundingClientRect();
    if (!pet || !mon) return null;
    return {
      pet: { x: pet.left - s.left + pet.width * 0.74, y: pet.top - s.top + pet.height * 0.42 },
      mon: { x: mon.left - s.left + mon.width * 0.5, y: mon.top - s.top + mon.height * 0.44 },
      coin: coin ? { x: coin.left - s.left + coin.width * 0.5, y: coin.top - s.top + coin.height * 0.5 } : { x: s.width - 40, y: 24 },
      deck: panel ? { x: panel.left - s.left + panel.width * 0.5, y: panel.top - s.top + 20 } : { x: s.width * 0.5, y: s.height - 220 },
    };
  }, []);

  // ===== 事件 → 演出 =====
  useEffect(() => {
    if (!event) return;
    const a = measure();
    if (!a) return;
    const ev = event;

    if (ev.kind === "letter") {
      if (ev.ok) {
        playSfx("zap");
        const dx = a.deck.x - a.pet.x;
        const dy = a.deck.y - a.pet.y;
        spawn({ key: `b${++fxKey.current}`, kind: "bolt", x: a.pet.x, y: a.pet.y, dx, dy }, 420);
        spawn(
          { key: `s${++fxKey.current}`, kind: "spark", x: a.deck.x, y: a.deck.y, tx: (Math.random() - 0.5) * 46, ty: -18 - Math.random() * 22, color: "#fde047", size: 7, delay: 260 },
          800,
        );
        playPet("is-casting", 300);
      } else {
        playSfx("buzz");
        spawn(
          { key: `s${++fxKey.current}`, kind: "spark", x: a.deck.x, y: a.deck.y, tx: (Math.random() - 0.5) * 30, ty: 14, color: "#fda4af", size: 6, delay: 0 },
          600,
        );
      }
      return;
    }

    if (ev.kind === "spell") {
      playSfx("cast");
      playPet("is-casting", 480);
      const dx = a.mon.x - a.pet.x;
      const dy = a.mon.y - a.pet.y;
      spawn({ key: `b${++fxKey.current}`, kind: "bolt", x: a.pet.x, y: a.pet.y, dx, dy }, 460);
      later(260, () => {
        playSfx("hit");
        playMonster("is-hit", 560);
        addTrauma(ev.fusion ? 0.62 : 0.42);
        setFxItems((list) => [
          ...list,
          ...Array.from({ length: ev.fusion ? 16 : 10 }, (_, i) => {
            const ang = (Math.PI * 2 * i) / (ev.fusion ? 16 : 10) + Math.random() * 0.5;
            const dist = 34 + Math.random() * 46;
            return {
              key: `p${++fxKey.current}`,
              kind: "spark" as const,
              x: a.mon.x, y: a.mon.y,
              tx: Math.cos(ang) * dist, ty: Math.sin(ang) * dist,
              color: i % 3 === 0 ? "#fff7ed" : ev.fusion ? "#fbbf24" : "#fca5a5",
              size: 6 + Math.random() * 6, delay: 0,
            };
          }),
          { key: `d${++fxKey.current}`, kind: "dmg" as const, x: a.mon.x, y: a.mon.y - 30, text: "HIT", tone: "text-amber-200", delay: 0, big: true },
        ]);
        later(620, () => setFxItems((list) => list.filter((i) => !(i.kind === "spark" && i.delay === 0 && i.x === a.mon.x))));
      });
      later(430, () => playSfx("coin"));
      const coins = Math.min(6, 2 + Math.floor(ev.gold / 2));
      for (let i = 0; i < coins; i++) {
        later(380 + i * 60, () => {
          const sx = a.mon.x + (Math.random() - 0.5) * 30;
          const sy = a.mon.y + (Math.random() - 0.5) * 24;
          spawn({ key: `c${++fxKey.current}`, kind: "coin", x: sx, y: sy, dx: a.coin.x - sx, dy: a.coin.y - sy, delay: 0 }, 900);
        });
      }
      if (ev.challenge) {
        later(300, () => spawn({ key: `r${++fxKey.current}`, kind: "ring", x: a.mon.x, y: a.mon.y, color: "#fbbf24", size: 150, delay: 0 }, 900));
      }
      if (ev.fusion) {
        later(320, () => {
          playSfx("combo");
          doFlash("gold");
          spawn({ key: `d${++fxKey.current}`, kind: "dmg", x: a.mon.x, y: a.mon.y - 74, text: `连击 ×${ev.combo}!`, tone: "text-orange-300", delay: 0, big: true }, 1100);
        });
      }
      return;
    }

    if (ev.kind === "wrong") {
      playSfx("hurt");
      playMonster("is-lunge", 520);
      playPet("is-hurt", 620);
      doFlash("red");
      addTrauma(0.7);
      setBrokenHeart(ev.heartsLeft);
      later(800, () => setBrokenHeart(-1));
      spawn({ key: `x${++fxKey.current}`, kind: "slash", x: a.pet.x + 16, y: a.pet.y - 8, delay: 120 }, 700);
      return;
    }

    if (ev.kind === "shieldAbsorb") {
      playSfx("shield");
      doFlash("green");
      spawn({ key: `r${++fxKey.current}`, kind: "ring", x: a.pet.x, y: a.pet.y, color: "#5eead4", size: 140, delay: 0 }, 900);
      spawn({ key: `d${++fxKey.current}`, kind: "dmg", x: a.pet.x, y: a.pet.y - 60, text: "护盾抵挡!", tone: "text-teal-200", delay: 0 }, 1100);
      return;
    }

    if (ev.kind === "skill") {
      if (ev.skill === "shield") {
        playSfx("shield");
        spawn({ key: `r${++fxKey.current}`, kind: "ring", x: a.pet.x, y: a.pet.y, color: "#5eead4", size: 150, delay: 0 }, 1000);
      } else if (ev.skill === "hint") {
        playSfx("hint");
        spawn({ key: `r${++fxKey.current}`, kind: "ring", x: a.deck.x, y: a.deck.y, color: "#fde047", size: 130, delay: 0 }, 1000);
      } else {
        playSfx("slow");
        spawn({ key: `r${++fxKey.current}`, kind: "ring", x: a.deck.x, y: a.deck.y, color: "#7dd3fc", size: 160, delay: 0 }, 1200);
      }
      return;
    }

    if (ev.kind === "victory") {
      playSfx("victory");
      playMonster("is-dead", 2600);
      doFlash("gold");
      addTrauma(0.5);
      for (let i = 0; i < 8; i++) {
        later(i * 70, () => {
          spawn(
            { key: `c${++fxKey.current}`, kind: "coin", x: a.mon.x + (Math.random() - 0.5) * 60, y: a.mon.y, dx: a.coin.x - a.mon.x, dy: a.coin.y - a.mon.y, delay: 0 },
            950,
          );
        });
      }
      spawn({ key: `r${++fxKey.current}`, kind: "ring", x: a.mon.x, y: a.mon.y, color: "#fde047", size: 190, delay: 0 }, 1200);
      return;
    }

    if (ev.kind === "defeat") {
      playSfx("defeat");
      playPet("is-faint", 2600);
      doFlash("red");
      addTrauma(0.55);
    }
  }, [event, measure, spawn, later, playPet, playMonster, doFlash, addTrauma]);

  // 怪物蓄力完成 → 迷雾弹砸向咒语面板
  useEffect(() => {
    if (battle.hazardSeq === prevHazard.current) return;
    if (battle.hazardSeq === 0) return;
    prevHazard.current = battle.hazardSeq;
    const a = measure();
    if (!a) return;
    playSfx("fog");
    spawn({ key: `f${++fxKey.current}`, kind: "fog", x: a.mon.x, y: a.mon.y, dx: a.deck.x - a.mon.x, dy: a.deck.y - a.mon.y }, 800);
    spawn({ key: `r${++fxKey.current}`, kind: "ring", x: a.deck.x, y: a.deck.y, color: "#a5b4fc", size: 140, delay: 520 }, 1400);
  }, [battle.hazardSeq, measure, spawn]);

  const hpPct = Math.max(0, Math.round((battle.enemyHp / Math.max(1, battle.enemyMaxHp)) * 100));
  const seconds = Math.ceil(unitMsLeft / 1000);
  const timerPct = unitMsTotal > 0 ? Math.max(0, Math.min(1, unitMsLeft / unitMsTotal)) : 0;
  const charging = battle.chargePhase === "charging";
  const chargePct = charging ? Math.min(1, battle.chargingMs / 5000) : 0;

  return (
    <section ref={stageRef} className="battle-stage relative flex flex-col overflow-hidden select-none">
      {/* ---------- 场景（会震动的世界层） ---------- */}
      <div className="scene relative min-h-[270px] flex-1 overflow-hidden">
        <div ref={worldRef} className="absolute inset-0 will-change-transform">
          <Backdrop />

          {/* 怪物 */}
          <div className={`absolute right-[2%] top-[60px] w-[39%] max-w-[196px] ${battle.stunMs > 0 ? "is-stunned" : ""}`}>
            <EnemyPlate name={enemy.name} hp={battle.enemyHp} maxHp={battle.enemyMaxHp} pct={hpPct} />
            <div className={`actor monster mx-auto mt-1 w-[92%] ${monsterAnim} ${charging ? "is-charging" : ""}`}>
              <div ref={monsterRef} className="actor-bob relative">
                <Monster kind={enemy.key} />
                {battle.stunMs > 0 && (
                  <div className="stun-stars" aria-hidden>
                    <span>✦</span><span>✧</span><span>✦</span>
                  </div>
                )}
              </div>
              <div className="ground-shadow mx-auto -mt-3 w-[70%]" />
            </div>
            {charging && (
              <div className="charge-bubble" aria-hidden>
                <div className="charge-ring" style={{ background: `conic-gradient(#f87171 ${Math.round(chargePct * 360)}deg, rgba(255,255,255,0.18) 0deg)` }} />
                <span>!</span>
              </div>
            )}
          </div>

          {/* 语灵 */}
          <div className="absolute bottom-[12px] left-[2%] w-[42%] max-w-[208px]">
            <div className={`actor relative ${petAnim}`}>
              <div ref={petRef} className="actor-bob-slow relative h-40 w-40">
                <PetAvatar species={petSpecies} cosmetics={petCosmetics} />
                {battle.shieldActive && <div className="shield-bubble" aria-hidden />}
              </div>
              <div className="ground-shadow mx-auto -mt-3 w-[66%]" />
            </div>
          </div>
        </div>

        {/* ---------- HUD ---------- */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-1.5 p-2 pt-safe">
          <div className="pointer-events-auto flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onPauseChange(true)}
                className="hud-chip grid h-7 w-7 place-items-center text-white/85 transition active:scale-95"
                aria-label="退出试炼"
              >
                <ExitIcon className="h-3.5 w-3.5" />
              </button>
              <div className="hud-chip flex items-center gap-0.5 px-2 py-1">
                {Array.from({ length: battle.maxHearts }).map((_, i) => (
                  <Heart key={i} lost={i >= battle.hearts} breaking={brokenHeart === i} />
                ))}
              </div>
            </div>
            <span className="pl-1 text-[10px] font-bold text-white/70 drop-shadow">{minigameLabel}</span>
          </div>

          <div className="pointer-events-auto">
            <div className={`hud-chip flex items-center gap-1.5 px-2.5 py-1 ${seconds <= 5 ? "timer-low" : ""}`}>
              <HourglassIcon className="h-3.5 w-3.5 text-sky-200" />
              <span className={`text-xs font-black tabular-nums ${seconds <= 5 ? "text-red-300" : "text-white"}`}>{seconds}s</span>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-col items-end gap-1">
            <div className="flex items-center gap-1.5">
              {battle.combo >= 2 && (
                <span key={battle.combo} className="hud-chip combo-chip animate-combo-pop px-2 py-1 text-[11px] font-black text-orange-200">
                  连击 ×{battle.combo}
                </span>
              )}
              <div ref={coinRef} className="hud-chip flex items-center gap-1 px-2 py-1">
                <CoinIcon className="h-3.5 w-3.5" />
                <span className="text-xs font-black tabular-nums text-amber-200">{battle.gold}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !muted;
                setMuted(next);
                setSfxMuted(next);
                if (!next) playSfx("pop");
              }}
              className="pointer-events-auto grid h-7 w-7 place-items-center rounded-full bg-black/35 text-[11px] text-white/85 ring-1 ring-white/15 backdrop-blur active:scale-95"
              aria-label={muted ? "开启声音" : "关闭声音"}
            >
              {muted ? <MuteIcon className="h-3.5 w-3.5" /> : <SoundIcon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* ---------- 技能栏 ---------- */}
        <div className="absolute bottom-2.5 right-2 z-40 flex flex-col gap-1.5">
          {(
            [
              { key: "shield", icon: <ShieldIcon className="h-5 w-5" />, label: "护盾", active: battle.shieldActive },
              { key: "hint", icon: <BulbIcon className="h-5 w-5" />, label: "灵光", active: false },
              { key: "slow", icon: <ClockIcon className="h-5 w-5" />, label: "缓时", active: false },
            ] as const
          ).map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => onSkill(s.key)}
              disabled={battle.skills[s.key] <= 0 || battle.phase !== "playing" || (s.key === "shield" && battle.shieldActive)}
              className={`skill-btn ${s.active ? "skill-btn-active" : ""}`}
              aria-label={`${s.label} ×${battle.skills[s.key]}`}
            >
              {s.icon}
              <span className="skill-count">{battle.skills[s.key]}</span>
            </button>
          ))}
        </div>

        {/* 计时进度条（栈在面板顶） */}
        <div className="absolute inset-x-0 bottom-0 z-40 h-1 bg-black/30">
          <div
            className={`h-full transition-[width] duration-100 ${timerPct < 0.2 ? "bg-red-500" : timerPct < 0.5 ? "bg-amber-400" : "bg-emerald-400"}`}
            style={{ width: `${timerPct * 100}%` }}
          />
        </div>
      </div>

      {/* ---------- 特效层（覆盖整个舞台） ---------- */}
      <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
        {fxItems.map((f) => {
          if (f.kind === "bolt") {
            return (
              <div
                key={f.key}
                className={`fx-bolt ${f.mint ? "fx-bolt-mint" : ""}`}
                style={{ left: f.x, top: f.y, "--dx": `${f.dx}px`, "--dy": `${f.dy}px` } as React.CSSProperties}
              />
            );
          }
          if (f.kind === "spark") {
            return (
              <span
                key={f.key}
                className="fx-spark"
                style={{
                  left: f.x, top: f.y, width: f.size, height: f.size, background: f.color,
                  animationDelay: `${f.delay}ms`, "--tx": `${f.tx}px`, "--ty": `${f.ty}px`,
                } as React.CSSProperties}
              />
            );
          }
          if (f.kind === "dmg") {
            return (
              <span
                key={f.key}
                className={`fx-dmg ${f.big ? "fx-dmg-big" : ""} ${f.tone}`}
                style={{ left: f.x, top: f.y, animationDelay: `${f.delay}ms` }}
              >
                {f.text}
              </span>
            );
          }
          if (f.kind === "coin") {
            return (
              <span
                key={f.key}
                className="fx-coin"
                style={{ left: f.x, top: f.y, animationDelay: `${f.delay}ms`, "--dx": `${f.dx}px`, "--dy": `${f.dy}px` } as React.CSSProperties}
              />
            );
          }
          if (f.kind === "fog") {
            return (
              <span
                key={f.key}
                className="fx-fog"
                style={{ left: f.x, top: f.y, "--dx": `${f.dx}px`, "--dy": `${f.dy}px` } as React.CSSProperties}
              />
            );
          }
          if (f.kind === "ring") {
            return (
              <span
                key={f.key}
                className="fx-ring"
                style={{
                  left: f.x, top: f.y, width: f.size, height: f.size, borderColor: f.color,
                  animationDelay: `${f.delay}ms`,
                }}
              />
            );
          }
          return (
            <span key={f.key} className="fx-slash" style={{ left: f.x, top: f.y, animationDelay: `${f.delay}ms` }} />
          );
        })}
        {flash && <div className={`fx-flash fx-flash-${flash}`} />}
      </div>

      {/* ---------- 咒语面板 ---------- */}
      <div
        ref={panelRef}
        className="relative z-20 shrink-0 rounded-t-[1.7rem] border-t border-white/10 bg-gradient-to-b from-[#2c2564] to-[#1e1946] px-3 pb-3 pb-safe pt-1.5 shadow-[0_-12px_32px_rgba(0,0,0,0.4)]"
      >
        <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-white/20" />
        {children}
      </div>

      {/* ---------- 撤退确认弹窗 ---------- */}
      <dialog
        ref={exitDialogRef}
        className="battle-exit-dialog"
        onCancel={(e) => {
          e.preventDefault();
          onPauseChange(false);
        }}
        onClick={(e) => {
          if (e.target === exitDialogRef.current) onPauseChange(false);
        }}
      >
        <div className="game-card rounded-3xl p-5 text-center text-white shadow-2xl">
          <div className="mx-auto h-20 w-20">
            <PetAvatar species={petSpecies} cosmetics={petCosmetics} />
          </div>
          <h2 className="mt-2 text-lg font-black text-white">暂时撤退吗？</h2>
          <p className="mt-1 text-xs leading-relaxed text-white/70">
            当前试炼进度不会保存，随时可以回来再战。
          </p>
          <div className="mt-4 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => onPauseChange(false)}
              className="game-btn-gold flex items-center justify-center gap-1.5 py-3 text-sm font-black text-white"
            >
              <SwordIcon className="h-4 w-4" />
              <span>继续战斗</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onPauseChange(false);
                onExit();
              }}
              className="rounded-2xl bg-white/10 py-3 text-sm font-bold text-white/85 ring-1 ring-white/15 transition active:scale-95"
            >
              回到地图
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}

/* ================= 子组件 ================= */

function Backdrop() {
  return (
    <div className="absolute inset-0" aria-hidden>
      <img
        src={withBasePath("/game-art/bg-battle-midnight.png")}
        alt=""
        aria-hidden
        width={960}
        height={720}
        decoding="async"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-bottom"
      />
      {/* 顶部 HUD 与底部地面阅读暗角 */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#130e30]/55 via-transparent to-[#0f172a]/55" />

      {STARS.map(([x, y], i) => (
        <span
          key={i}
          className="star-dot"
          style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i % 5) * 0.7}s` }}
        />
      ))}

      {/* 流动薄雾 */}
      <div className="fog-a absolute inset-x-[-20%] bottom-[16%] h-16 rounded-[100%] bg-[#8fb8c9]/15 blur-xl" />
      <div className="fog-b absolute inset-x-[-10%] bottom-[24%] h-12 rounded-[100%] bg-[#a5c8d8]/10 blur-lg" />

      {/* 萤火虫 */}
      {FLIES.map((f, i) => (
        <span key={i} className="firefly" style={{ left: f.left, top: f.top, animationDelay: `${f.delay}s` }} />
      ))}
    </div>
  );
}

function EnemyPlate({ name, hp, maxHp, pct }: { name: string; hp: number; maxHp: number; pct: number }) {
  const segments = Math.max(1, Math.min(20, maxHp));
  const filled = Math.round((pct / 100) * segments);
  return (
    <div className="rounded-xl bg-black/40 px-2 py-1 ring-1 ring-white/15 backdrop-blur-sm">
      <div className="flex items-center justify-between text-[10px] font-bold">
        <span className="text-white/90">{name}</span>
        <span className="tabular-nums text-white/70">
          {hp}/{maxHp}
        </span>
      </div>
      <div className="mt-0.5 flex gap-[2px]">
        {Array.from({ length: segments }).map((_, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
              i < filled ? "bg-gradient-to-r from-red-400 to-rose-500" : "bg-white/15"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function Heart({ lost, breaking }: { lost: boolean; breaking: boolean }) {
  return (
    <span className={`inline-block ${breaking ? "heart-breaking" : ""}`}>
      <svg viewBox="0 0 24 24" className={`h-4 w-4 ${lost ? "opacity-30 grayscale" : ""}`}>
        <path
          d="M12 21s-7.5-4.7-9.5-9C1.1 8.6 3 5.5 6.2 5.5c2 0 3.3 1.1 4 2.2.6 1 1.2 1 1.8 0 .7-1.1 2-2.2 4-2.2 3.2 0 5.1 3.1 3.7 6.5-2 4.3-7.7 9-7.7 9z"
          fill={lost ? "#57534e" : "#f43f5e"}
          stroke={lost ? "#3f3a36" : "#be123c"}
          strokeWidth="1.4"
        />
        {!lost && <path d="M7 9.2c0-1.3 1-2.3 2.3-2.3" fill="none" stroke="#fecdd3" strokeWidth="1.4" strokeLinecap="round" />}
      </svg>
    </span>
  );
}

/* ---- 小图标 ---- */
function CoinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="9.5" fill="#fbbf24" stroke="#b45309" strokeWidth="2" />
      <circle cx="12" cy="12" r="5.5" fill="none" stroke="#fde68a" strokeWidth="2" />
    </svg>
  );
}
function HourglassIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
      <path d="M6 3h12M6 21h12M7 3c0 6 5 6 5 9s-5 3-5 9M17 3c0 6-5 6-5 9s5 3 5 9" />
    </svg>
  );
}
function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden>
      <path d="M12 2.5 20 6v6c0 5-3.5 8-8 9.5C7.5 20 4 17 4 12V6z" />
      <path d="m8.5 11.5 2.5 2.5 4.5-5" />
    </svg>
  );
}
function BulbIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
      <path d="M9 18h6M10 21h4M12 3a6.5 6.5 0 0 0-4 11.6c.8.7 1 1.5 1 2.4h6c0-.9.2-1.7 1-2.4A6.5 6.5 0 0 0 12 3z" />
    </svg>
  );
}
function ClockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 2M9 2h6" />
    </svg>
  );
}
function SoundIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 9v6h4l5 4V5L8 9z" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  );
}
function MuteIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
      <path d="M4 9v6h4l5 4V5L8 9z" />
      <path d="m16 9 6 6M22 9l-6 6" />
    </svg>
  );
}

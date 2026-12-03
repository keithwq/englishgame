"use client";

import type { CSSProperties } from "react";

export type SkillFxState = { type: "shield" | "hint" | "heart"; id: number } | null;

/** 宠物技能全屏特效：护盾 / 灵光提示 / 额外生命 */
export default function SkillFx({ fx }: { fx: SkillFxState }) {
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

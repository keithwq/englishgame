"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { playSfx } from "@/lib/sfx";

export default function StartAdventureButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleStart() {
    if (loading) return;
    setLoading(true);
    setError("");
    playSfx("gameStart");
    try {
      const res = await fetch("/api/auth/guest", { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "唤醒世界失败，请重试");
        setLoading(false);
        return;
      }
      router.push("/onboarding");
      router.refresh();
    } catch {
      setError("网络异常，请重试");
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleStart}
        disabled={loading}
        className="flex w-full items-center justify-between border-b border-amber-300/20 bg-gradient-to-r from-amber-400/22 via-amber-500/10 to-transparent px-5 py-4 text-left transition hover:from-amber-400/32 active:scale-[0.99] disabled:opacity-65"
      >
        <div>
          <div className="flex items-center gap-2 text-lg font-black tracking-wider text-amber-200">
            <span className="text-amber-300">▶</span>
            <span>{loading ? "正在展开星语契约…" : "开始游戏"}</span>
          </div>
          <div className="mt-0.5 pl-6 text-[11px] text-amber-100/75">
            立定语灵契约，开启第一章
          </div>
        </div>
        <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-[#2a1506]">
          立档启程
        </span>
      </button>
      {error && (
        <div className="bg-rose-500/20 px-4 py-2 text-center text-xs font-bold text-rose-200">
          {error}
        </div>
      )}
    </div>
  );
}

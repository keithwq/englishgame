"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function FeedButton({ mood = 80 }: { mood?: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  async function interact() {
    setLoading(true);
    setMsg("");
    const r = await fetch("/api/pet/feed", { method: "POST" });
    const j = await r.json();
    setLoading(false);
    if (j.ok) {
      setMsg("✨ 摸摸语灵！心情 +20，经验 +10（免费互动）");
      router.refresh();
    } else {
      setMsg(j.error || "先休息一会儿再来摸摸吧");
    }
    setTimeout(() => setMsg(""), 2800);
  }

  return (
    <div>
      <button
        type="button"
        onClick={interact}
        disabled={loading}
        className="w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3 text-sm font-black text-white shadow-md shadow-emerald-500/20 transition active:scale-95 disabled:opacity-60"
      >
        {loading ? "互动中…" : `✨ 摸摸语灵回心情（免费 · 当前 ${mood}/100）`}
      </button>
      {msg && (
        <div className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-center text-xs font-bold text-amber-800 ring-1 ring-amber-200">
          {msg}
        </div>
      )}
    </div>
  );
}

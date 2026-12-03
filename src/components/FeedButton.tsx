"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function FeedButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  async function feed() {
    setLoading(true);
    setMsg("");
    const r = await fetch("/api/pet/feed", { method: "POST" });
    const j = await r.json();
    setLoading(false);
    if (j.ok) {
      setMsg("🍖 喂食成功！心情 +25，经验 +15");
      router.refresh();
    } else {
      setMsg("❌ " + (j.error || "失败"));
    }
    setTimeout(() => setMsg(""), 2500);
  }

  return (
    <div>
      <button
        onClick={feed}
        disabled={loading}
        className="w-full rounded-2xl bg-brand-500 py-3.5 text-lg font-bold text-white shadow-lg shadow-brand-500/30 active:scale-95 disabled:opacity-60"
      >
        {loading ? "喂食中…" : "🍖 喂食萌宠（5 金币）"}
      </button>
      {msg && <div className="mt-2 rounded-xl bg-cream px-3 py-2 text-center text-sm font-semibold text-ink">{msg}</div>}
    </div>
  );
}

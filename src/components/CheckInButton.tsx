"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CheckInButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  async function checkin() {
    setLoading(true);
    const r = await fetch("/api/community/checkin", { method: "POST" });
    const j = await r.json();
    setLoading(false);
    if (j.ok) {
      setMsg(j.data.alreadyChecked ? "今天已打卡 ✓" : `✅ 打卡成功！+${j.data.xp} XP`);
      router.refresh();
    } else {
      setMsg("❌ " + (j.error || "失败"));
    }
    setTimeout(() => setMsg(""), 2500);
  }

  return (
    <div>
      <button
        onClick={checkin}
        disabled={loading}
        className="w-full rounded-2xl bg-gradient-to-r from-brand-400 to-brand-600 py-3.5 text-lg font-bold text-white shadow-lg active:scale-95 disabled:opacity-60"
      >
        {loading ? "打卡中…" : "📅 今日打卡"}
      </button>
      {msg && <div className="mt-2 rounded-xl bg-cream px-3 py-2 text-center text-sm font-semibold text-ink">{msg}</div>}
    </div>
  );
}
